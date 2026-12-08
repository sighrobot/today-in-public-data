/**
 * Calendar-date helpers and the `{date…}` / `{secret:…}` variable syntax.
 * Dates are plain `YYYY-MM-DD` strings; arithmetic happens in UTC so it never
 * drifts with the host's timezone.
 */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export function isDateString(s: unknown): s is string {
  if (typeof s !== 'string') return false
  const m = DATE_RE.exec(s)
  if (!m) return false
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))
  return (
    d.getUTCFullYear() === +m[1] &&
    d.getUTCMonth() === +m[2] - 1 &&
    d.getUTCDate() === +m[3]
  )
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

/** Today's date in the given zone (default: the runtime's local zone). */
export function today(timeZone?: string): string {
  return dateInZone(Date.now(), timeZone)
}

const dtfCache = new Map<string, Intl.DateTimeFormat>()
function dtf(timeZone: string) {
  let f = dtfCache.get(timeZone)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    dtfCache.set(timeZone, f)
  }
  return f
}

function zoneParts(ms: number, timeZone: string) {
  const parts: Record<string, number> = {}
  for (const p of dtf(timeZone).formatToParts(new Date(ms))) {
    if (p.type !== 'literal') parts[p.type] = Number(p.value)
  }
  return parts
}

export function dateInZone(ms: number, timeZone?: string): string {
  if (!timeZone) {
    const d = new Date(ms)
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  }
  const p = zoneParts(ms, timeZone)
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`
}

/** Offset of `timeZone` from UTC at instant `ms`, in ms. */
export function zoneOffset(ms: number, timeZone: string): number {
  if (timeZone === 'UTC') return 0
  const p = zoneParts(ms, timeZone)
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  return asUtc - Math.floor(ms / 1000) * 1000
}

/** Epoch ms of a wall-clock time in `timeZone`. */
export function zonedTimeToUtc(
  y: number,
  mo: number,
  d: number,
  h = 0,
  mi = 0,
  s = 0,
  ms = 0,
  timeZone = 'UTC',
): number {
  const guess = Date.UTC(y, mo - 1, d, h, mi, s, ms)
  if (timeZone === 'UTC') return guess
  const first = guess - zoneOffset(guess, timeZone)
  // A second pass settles instants near DST transitions.
  return guess - zoneOffset(first, timeZone)
}

/** Start of `date` (midnight) in `timeZone`, epoch ms. */
export function startOfDay(date: string, timeZone = 'UTC'): number {
  const [y, m, d] = date.split('-').map(Number)
  return zonedTimeToUtc(y, m, d, 0, 0, 0, 0, timeZone)
}

export function pad(n: number, w = 2) {
  return String(n).padStart(w, '0')
}

/**
 * Format a calendar date. Tokens: YYYY YY MMMM MMM MM M DD D; whole-format
 * keywords: `unix` (epoch s), `ms` (epoch ms), `iso` (UTC instant), all
 * measured at midnight in `timeZone`.
 */
export function formatDate(
  date: string,
  format: string,
  timeZone = 'UTC',
): string {
  if (format === 'unix')
    return String(Math.floor(startOfDay(date, timeZone) / 1000))
  if (format === 'ms') return String(startOfDay(date, timeZone))
  if (format === 'iso')
    return new Date(startOfDay(date, timeZone)).toISOString()
  const [y, m, d] = date.split('-').map(Number)
  return format.replace(/YYYY|YY|MMMM|MMM|MM|M|DD|D/g, (tok) => {
    switch (tok) {
      case 'YYYY':
        return String(y)
      case 'YY':
        return pad(y % 100)
      case 'MMMM':
        return MONTHS[m - 1]
      case 'MMM':
        return MONTHS[m - 1].slice(0, 3)
      case 'MM':
        return pad(m)
      case 'M':
        return String(m)
      case 'DD':
        return pad(d)
      default:
        return String(d)
    }
  })
}

export interface VarContext {
  date: string
  timeZone?: string
  /** Resolves `{secret:NAME}`; return undefined when unset. */
  secret?: (name: string) => string | undefined
}

const VAR_RE =
  /\{(date(?:[+-]\d+)?(?::[^{}]+)?|secret:[A-Z0-9_]+(?:\|[^{}]*)?)\}/g

/** Replace `{date…}` and `{secret:…}` variables. Other braces are left alone. */
export function interpolateVars(input: string, ctx: VarContext): string {
  return input.replace(VAR_RE, (_, expr: string) => {
    if (expr.startsWith('secret:')) {
      const [name, fallback] = expr.slice(7).split('|')
      const value = ctx.secret?.(name) || fallback
      if (!value) throw new Error(`missing secret ${name}`)
      return value
    }
    const m = /^date([+-]\d+)?(?::(.+))?$/.exec(expr)!
    const date = m[1] ? addDays(ctx.date, Number(m[1])) : ctx.date
    return formatDate(date, m[2] ?? 'YYYY-MM-DD', ctx.timeZone)
  })
}

/** Names of every `{secret:NAME}` an input string references. */
export function secretNames(input: string): string[] {
  return [...input.matchAll(/\{secret:([A-Z0-9_]+)/g)].map((m) => m[1])
}
