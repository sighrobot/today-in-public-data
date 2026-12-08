import { pad, zonedTimeToUtc } from './dates'

export interface ParsedTime {
  /** Epoch ms. For all-day values: midnight UTC of `date`. */
  ms: number
  /** Set for date-only values. */
  date?: string
}

const MONTHS: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
}

const ISO_RE =
  /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2})(?:[.,](\d+))?)?)?\s*(Z|UTC|GMT|[+-]\d{2}(?::?\d{2})?)?$/i
const JPL_RE =
  /^(\d{4})-([A-Za-z]{3})-(\d{1,2})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/
const US_RE =
  /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AP]M)?)?$/i

function dateOnly(y: number, m: number, d: number): ParsedTime | null {
  const ms = Date.UTC(y, m - 1, d)
  const check = new Date(ms)
  if (check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) return null
  return { ms, date: `${y}-${pad(m)}-${pad(d)}` }
}

function wallClock(
  y: number,
  m: number,
  d: number,
  h: number,
  mi: number,
  s: number,
  frac: string | undefined,
  zone: string | undefined,
  timeZone: string,
): ParsedTime {
  const msPart = frac ? Number(frac.slice(0, 3).padEnd(3, '0')) : 0
  if (zone) {
    const z = zone.toUpperCase()
    let offsetMin = 0
    if (z !== 'Z' && z !== 'UTC' && z !== 'GMT') {
      const sign = z[0] === '-' ? -1 : 1
      const digits = z.slice(1).replace(':', '')
      offsetMin =
        sign *
        (Number(digits.slice(0, 2)) * 60 + Number(digits.slice(2, 4) || 0))
    }
    return { ms: Date.UTC(y, m - 1, d, h, mi, s, msPart) - offsetMin * 60_000 }
  }
  return { ms: zonedTimeToUtc(y, m, d, h, mi, s, msPart, timeZone) }
}

/**
 * Turn a source's time value into an instant (or a calendar date).
 * Strings without an offset are read as wall-clock time in `timeZone`.
 */
export function parseTime(value: unknown, timeZone = 'UTC'): ParsedTime | null {
  if (value === null || value === undefined || value === '') return null

  if (
    typeof value === 'number' ||
    (typeof value === 'string' && /^-?\d+(\.\d+)?$/.test(value))
  ) {
    const str = String(value)
    if (/^(1[6-9]|2[01])\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/.test(str)) {
      return dateOnly(+str.slice(0, 4), +str.slice(4, 6), +str.slice(6, 8))
    }
    const n = Number(value)
    if (!Number.isFinite(n)) return null
    // Epoch seconds until the year 5138, milliseconds after.
    return { ms: Math.abs(n) < 1e11 ? n * 1000 : n }
  }

  if (typeof value !== 'string') return null
  const s = value.trim()

  let m = ISO_RE.exec(s)
  if (m) {
    const [, y, mo, d, h, mi, sec, frac, zone] = m
    if (h === undefined) return dateOnly(+y, +mo, +d)
    return wallClock(+y, +mo, +d, +h, +mi, +(sec ?? 0), frac, zone, timeZone)
  }

  m = JPL_RE.exec(s)
  if (m) {
    const mo = MONTHS[m[2].toLowerCase()]
    if (!mo) return null
    if (m[4] === undefined) return dateOnly(+m[1], mo, +m[3])
    return wallClock(
      +m[1],
      mo,
      +m[3],
      +m[4],
      +m[5],
      +(m[6] ?? 0),
      undefined,
      undefined,
      timeZone,
    )
  }

  m = US_RE.exec(s)
  if (m) {
    const [, mo, d, y, h, mi, sec, ampm] = m
    if (h === undefined) return dateOnly(+y, +mo, +d)
    let hour = +h % (ampm ? 12 : 24)
    if (ampm?.toUpperCase() === 'PM') hour += 12
    return wallClock(
      +y,
      +mo,
      +d,
      hour,
      +mi,
      +(sec ?? 0),
      undefined,
      undefined,
      timeZone,
    )
  }

  // RFC 2822 and friends. Only trust it when the string names a zone.
  if (/(GMT|UTC|Z|[+-]\d{4})\s*$/i.test(s)) {
    const ms = Date.parse(s)
    if (!Number.isNaN(ms)) return { ms }
  }
  return null
}
