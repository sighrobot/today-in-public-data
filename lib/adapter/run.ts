import { parseCsv } from './csv'
import { addDays, dateInZone, interpolateVars, startOfDay } from './dates'
import { getPath, render, renderString, type Scope } from './template'
import { parseTime } from './time'
import type {
  Adapter,
  Condition,
  Field,
  SourceEvent,
  SourceResult,
} from './types'

export const DEFAULT_JQP_URL = 'https://jqp.vercel.app/api/v0'
export const DEFAULT_LIMIT = 2000
const MAX_BODY = 4000

export interface RunOptions {
  date: string
  /** Resolves `{secret:NAME}`. Leave out in the browser. */
  secret?: (name: string) => string | undefined
  fetch?: typeof fetch
  jqpUrl?: string
  /**
   * Route every request through jqp, using `.` as the filter for adapters
   * without one. Handy where only jqp is reachable; drops request headers.
   */
  alwaysViaJqp?: boolean
  timeoutMs?: number
  userAgent?: string
}

export class AdapterError extends Error {
  constructor(
    message: string,
    public upstream?: string,
  ) {
    super(message)
  }
}

/** The upstream request URL(s) for a date. With `redact`, secrets become •••. */
export function buildUrls(
  adapter: Adapter,
  date: string,
  secret?: (name: string) => string | undefined,
  redact = false,
): string[] {
  const ctx = {
    date,
    timeZone: adapter.timezone,
    secret: redact ? () => '•••' : secret,
  }
  const urls = Array.isArray(adapter.request.url)
    ? adapter.request.url
    : [adapter.request.url]
  return urls.map((raw) => {
    const url = new URL(interpolateVars(raw, ctx))
    for (const [k, v] of Object.entries(adapter.request.params ?? {})) {
      url.searchParams.set(k, interpolateVars(String(v), ctx))
    }
    return url.toString()
  })
}

/** The first upstream URL; convenient for single-URL adapters. */
export function buildUrl(
  adapter: Adapter,
  date: string,
  secret?: (name: string) => string | undefined,
  redact = false,
): string {
  return buildUrls(adapter, date, secret, redact)[0]
}

/** Prepend the requested date to a jq filter as `$date`. */
export function jqWithDate(filter: string, date: string) {
  return `${JSON.stringify(date)} as $date | ${filter}`
}

export function jqpRequestUrl(
  jqpUrl: string,
  upstream: string | string[],
  filter: string,
) {
  const u = new URL(jqpUrl)
  for (const url of Array.isArray(upstream) ? upstream : [upstream])
    u.searchParams.append('url', url)
  u.searchParams.set('jq', filter)
  return u.toString()
}

function parseBody(text: string, format: 'json' | 'csv' | undefined): unknown {
  const trimmed = text.trimStart()
  if (
    format === 'csv' &&
    !(trimmed.startsWith('[') || trimmed.startsWith('{'))
  ) {
    return parseCsv(text)
  }
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(
      `response is not valid JSON (starts with ${JSON.stringify(trimmed.slice(0, 40))})`,
    )
  }
}

export async function fetchSource(adapter: Adapter, opts: RunOptions) {
  const upstreams = buildUrls(adapter, opts.date, opts.secret)
  const shown = buildUrls(adapter, opts.date, opts.secret, true).join(' ')
  const viaJqp = Boolean(adapter.jq) || Boolean(opts.alwaysViaJqp)
  if (upstreams.length > 1 && !adapter.jq) {
    throw new AdapterError(
      'several request URLs need a jq filter to combine them',
      shown,
    )
  }
  const requestUrl = viaJqp
    ? jqpRequestUrl(
        opts.jqpUrl ?? DEFAULT_JQP_URL,
        upstreams,
        adapter.jq ? jqWithDate(adapter.jq, opts.date) : '.',
      )
    : upstreams[0]
  const doFetch = opts.fetch ?? fetch
  const headers: Record<string, string> = viaJqp
    ? {}
    : {
        accept: 'application/json, text/csv;q=0.9, */*;q=0.5',
        ...(opts.userAgent ? { 'user-agent': opts.userAgent } : {}),
        ...adapter.request.headers,
      }

  let res: Response
  try {
    res = await doFetch(requestUrl, {
      headers,
      signal: AbortSignal.timeout(opts.timeoutMs ?? 20_000),
    })
  } catch (e) {
    const err = e as Error
    const reason = err.name === 'TimeoutError' ? 'timed out' : err.message
    throw new AdapterError(`request failed: ${reason}`, shown)
  }

  const text = await res.text()
  if (res.status === 404 && adapter.request.notFoundIsEmpty && !viaJqp) {
    return { data: [], upstream: shown, viaJqp }
  }
  if (!res.ok) {
    let detail = ''
    try {
      const body = JSON.parse(text)
      detail = body?.error
        ? `: ${typeof body.error === 'string' ? body.error : JSON.stringify(body.error)}`
        : ''
    } catch {
      /* not JSON */
    }
    throw new AdapterError(
      `${viaJqp ? 'jqp' : 'source'} responded ${res.status}${detail}`,
      shown,
    )
  }

  try {
    return {
      data: parseBody(text, viaJqp ? 'json' : adapter.request.format),
      upstream: shown,
      viaJqp,
    }
  } catch (e) {
    throw new AdapterError((e as Error).message, shown)
  }
}

function passes(cond: Condition, scope: Scope): boolean {
  const v = render(cond.value, scope)
  const empty = v === undefined || v === null || v === ''
  if (cond.exists !== undefined && cond.exists === empty) return false
  if (cond.equals !== undefined && String(v) !== String(cond.equals))
    return false
  if (cond.in && !cond.in.map(String).includes(String(v))) return false
  if (cond.notIn && cond.notIn.map(String).includes(String(v))) return false
  if (
    cond.matches !== undefined &&
    !new RegExp(cond.matches, 'i').test(String(v ?? ''))
  )
    return false
  if (
    cond.notMatches !== undefined &&
    new RegExp(cond.notMatches, 'i').test(String(v ?? ''))
  )
    return false
  return true
}

const utcMidnight = (date: string) => {
  const [y, m, d] = date.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

const safeUrl = (u: string | undefined) =>
  u && /^https?:\/\//i.test(u) ? u : undefined

export interface MapResult {
  events: SourceEvent[]
  total: number
  truncated: boolean
}

/** Apply an adapter's `map` to a (possibly jq-transformed) response. */
export function mapResponse(
  adapter: Adapter,
  data: unknown,
  date: string,
): MapResult {
  const { map } = adapter
  const tz = adapter.timezone ?? 'UTC'
  const itemsPath = map.items
    ? interpolateVars(map.items, { date, timeZone: tz })
    : ''
  let items = getPath(data, itemsPath)
  if (items == null) items = []
  if (!Array.isArray(items)) {
    if (typeof items === 'object') items = Object.values(items as object)
    else throw new Error(`items at "${itemsPath || '$'}" is not a list`)
  }

  const dayStart = startOfDay(date, tz)
  const dayEnd = startOfDay(addDays(date, 1), tz)
  const windowed = (adapter.window ?? 'day') === 'day'
  const seen = new Map<string, number>()
  const events: SourceEvent[] = []

  for (const [index, item] of (items as unknown[]).entries()) {
    const scope: Scope = { item, root: data, date }
    if (map.where && !map.where.every((c) => passes(c, scope))) continue

    let start = utcMidnight(date)
    let allDay = true
    if (map.time) {
      const parsed = parseTime(render(map.time, scope), tz)
      if (!parsed) continue
      if (parsed.date) {
        if (windowed && parsed.date !== date) continue
      } else if (map.allDay) {
        const eventDate = dateInZone(parsed.ms, tz)
        if (windowed && eventDate !== date) continue
        start = utcMidnight(eventDate)
      } else {
        if (windowed && (parsed.ms < dayStart || parsed.ms >= dayEnd)) continue
        start = parsed.ms
        allDay = false
      }
    }

    const title = renderString(map.title, scope)?.trim() || '(untitled)'
    const baseId = renderString(map.id, scope) ?? String(index)
    const n = seen.get(baseId) ?? 0
    seen.set(baseId, n + 1)

    const event: SourceEvent = {
      id: n ? `${baseId}~${n}` : baseId,
      title,
      start,
    }
    if (allDay) event.allDay = true
    if (map.end && !allDay) {
      const end = parseTime(render(map.end, scope), tz)
      if (end && !end.date && end.ms > start) event.end = end.ms
    }
    const url = safeUrl(renderString(map.url, scope))
    if (url) event.url = url
    const image = safeUrl(renderString(map.image, scope))
    if (image) event.image = image
    const body = renderString(map.body, scope)
    if (body)
      event.body =
        body.length > MAX_BODY ? body.slice(0, MAX_BODY - 1) + '…' : body
    if (map.fields) {
      const fields: Field[] = []
      for (const [label, tpl] of Object.entries(map.fields)) {
        const v = renderString(tpl, scope)
        if (v !== undefined && v !== '') fields.push([label, v])
      }
      if (fields.length) event.fields = fields
    }
    if (map.lat && map.lon) {
      const lat = Number(render(map.lat, scope))
      const lon = Number(render(map.lon, scope))
      if (
        Number.isFinite(lat) &&
        Number.isFinite(lon) &&
        Math.abs(lat) <= 90 &&
        Math.abs(lon) <= 180 &&
        !(lat === 0 && lon === 0)
      ) {
        event.geo = [lat, lon]
      }
    }
    events.push(event)
  }

  events.sort(
    (a, b) =>
      Number(Boolean(b.allDay)) - Number(Boolean(a.allDay)) ||
      a.start - b.start,
  )
  const limit = adapter.limit ?? DEFAULT_LIMIT
  return {
    events: events.slice(0, limit),
    total: events.length,
    truncated: events.length > limit,
  }
}

export async function runAdapter(
  adapter: Adapter,
  opts: RunOptions,
): Promise<SourceResult> {
  const t0 = Date.now()
  const { data, upstream, viaJqp } = await fetchSource(adapter, opts)
  let mapped: MapResult
  try {
    mapped = mapResponse(adapter, data, opts.date)
  } catch (e) {
    throw new AdapterError(`mapping failed: ${(e as Error).message}`, upstream)
  }
  return {
    adapter: adapter.id,
    date: opts.date,
    ...mapped,
    upstream,
    via: viaJqp ? 'jqp' : 'direct',
    fetchedAt: new Date().toISOString(),
    ms: Date.now() - t0,
  }
}
