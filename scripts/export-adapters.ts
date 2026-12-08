/**
 * Print every built-in adapter.
 *
 *   npm run export-adapters                    JSON to stdout
 *   npm run export-adapters -- adapters.json   JSON to a file
 *   npm run export-adapters -- --markdown      a Markdown table, as in the README
 */
import { writeFileSync } from 'node:fs'
import { adapters } from '../adapters'

const args = process.argv.slice(2)
const markdown = args.includes('--markdown')
const out = args.find((a) => !a.startsWith('--'))

const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim()

const text = markdown
  ? [
      '| Source | Category | Region | Notes |',
      '| --- | --- | --- | --- |',
      ...adapters.map((a) => {
        const tags = [
          a.jq ? 'jq' : '',
          a.key ? `key: \`${a.key.env}\`` : '',
        ].filter(Boolean)
        return `| [${cell(a.name)}](${a.homepage}) \`${a.id}\` | ${a.category} | ${cell(a.region)} | ${tags.join(', ')} |`
      }),
    ].join('\n') + '\n'
  : JSON.stringify({ adapters }, null, 2) + '\n'

if (out) {
  writeFileSync(out, text)
  console.error(`Wrote ${adapters.length} adapters to ${out}`)
} else {
  process.stdout.write(text)
}
