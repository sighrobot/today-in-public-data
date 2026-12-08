/**
 * Run adapters against live sources and report what came back.
 *
 *   npm run check-adapters                      # all adapters, yesterday
 *   npm run check-adapters -- --date 2026-11-25 usgs-earthquakes fda-food-recalls
 *   npm run check-adapters -- --via-jqp         # fetch everything through jqp
 *   npm run check-adapters -- --show 3          # print the first 3 events of each
 *
 * --via-jqp routes direct requests through jqp with a `.` filter, which is
 * useful where only jqp is reachable (request headers are dropped).
 */
import { adapterById, adapters } from '../adapters'
import { addDays, today } from '../lib/adapter/dates'
import { runAdapter } from '../lib/adapter/run'

const args = process.argv.slice(2)
const flag = (name: string) => {
  const i = args.indexOf(name)
  if (i === -1) return undefined
  const value = args[i + 1]
  args.splice(i, 2)
  return value
}
const bool = (name: string) => {
  const i = args.indexOf(name)
  if (i === -1) return false
  args.splice(i, 1)
  return true
}

const date = flag('--date') ?? addDays(today(), -1)
const show = Number(flag('--show') ?? 0)
const viaJqp = bool('--via-jqp')
const ids = args.length ? args : adapters.map((a) => a.id)
const unknown = ids.filter((id) => !adapterById[id])
if (unknown.length) {
  console.error(`unknown adapter(s): ${unknown.join(', ')}`)
  process.exit(1)
}

const fmt = (ms: number) =>
  new Date(ms).toISOString().replace('T', ' ').slice(0, 16)
let failures = 0

await Promise.all(
  ids.map(async (id, i) => {
    // Stagger requests a little so jqp and the sources aren't hit all at once.
    await new Promise((r) => setTimeout(r, i * 150))
    const adapter = adapterById[id]
    try {
      const res = await runAdapter(adapter, {
        date,
        alwaysViaJqp: viaJqp,
        secret: (name) => process.env[name],
        userAgent: 'today-in-public-data adapter check',
        timeoutMs: 45_000,
      })
      const lines = [
        `✔ ${id.padEnd(30)} ${String(res.total).padStart(5)} events  ${res.ms}ms via ${res.via}`,
      ]
      for (const e of res.events.slice(0, show)) {
        const when = e.allDay ? 'all day         ' : fmt(e.start)
        lines.push(`    ${when}  ${e.title.slice(0, 90)}`)
        if (show && e.fields)
          lines.push(
            `      ${e.fields
              .map(([k, v]) => `${k}: ${v}`)
              .join(' | ')
              .slice(0, 160)}`,
          )
      }
      console.log(lines.join('\n'))
    } catch (e) {
      failures++
      const err = e as Error & { upstream?: string }
      console.log(
        `✘ ${id.padEnd(30)} ${err.message}${err.upstream ? `\n    ${err.upstream}` : ''}`,
      )
    }
  }),
)

console.log(
  `\n${ids.length - failures}/${ids.length} adapters responded for ${date}`,
)
process.exit(failures ? 1 : 0)
