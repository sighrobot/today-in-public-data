const cache = new Map<string, Intl.DateTimeFormat>()
const f = (opts: Intl.DateTimeFormatOptions) => {
  const key = JSON.stringify(opts)
  let fmt = cache.get(key)
  if (!fmt) cache.set(key, (fmt = new Intl.DateTimeFormat(undefined, opts)))
  return fmt
}

export const formatTime = (ms: number) =>
  f({ hour: 'numeric', minute: '2-digit' }).format(ms)

export const formatHour = (ms: number) => f({ hour: 'numeric' }).format(ms)

export const formatLongDate = (date: string) =>
  f({
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(Date.parse(`${date}T00:00:00Z`))

export const formatTitleDate = (date: string) =>
  f({ month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(
    Date.parse(`${date}T00:00:00Z`),
  )

export const formatShortDate = (ms: number) =>
  f({ month: 'short', day: 'numeric' }).format(ms)

export const formatFull = (ms: number) =>
  f({
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(ms)

const rtf =
  typeof Intl !== 'undefined'
    ? new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })
    : null

export function formatRelative(ms: number, now = Date.now()) {
  if (!rtf) return ''
  const diff = ms - now
  const abs = Math.abs(diff)
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ['year', 365 * 864e5],
    ['month', 30 * 864e5],
    ['day', 864e5],
    ['hour', 36e5],
    ['minute', 6e4],
  ]
  for (const [unit, size] of units)
    if (abs >= size) return rtf.format(Math.round(diff / size), unit)
  return rtf.format(Math.round(diff / 1000), 'second')
}

export const formatNumber = (n: number) => n.toLocaleString()

/** Local midnight of a calendar date in the viewer's zone. */
export function localDayStart(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d).getTime()
}
