/**
 * Adapter definitions are plain, JSON-serializable data. Nothing in here may
 * hold a function: an adapter must survive `JSON.parse(JSON.stringify(a))`
 * unchanged, so that it can be stored, shared, pasted into the UI or served
 * from `/api/adapters`.
 *
 * Two kinds of placeholders are used:
 *
 * - `{date}` style *date variables* (single braces) in request URLs, params
 *   and `map.items`. See `lib/adapter/dates.ts`.
 *     {date}            2026-12-08
 *     {date+1}          2026-12-09
 *     {date:YYYYMMDD}   20261208
 *     {date+1:unix}     epoch seconds of the next day's midnight (adapter tz)
 *     {secret:NAME|DEMO_KEY}  server-side secret with an optional fallback
 *
 * - `{{path}}` style *item templates* (double braces) in `map` fields. See
 *   `lib/adapter/template.ts`.
 *     "{{properties.title}}"                 raw value of a path
 *     "{{descriptor ?? complaint_type}}"     first non-empty alternative
 *     "{{mag|fixed:1}} magnitude"            filters and interpolation
 */

export const CATEGORIES = [
  'Earth & Space',
  'Government & Law',
  'Health & Safety',
  'Cities',
  'Science & Research',
  'Culture & Media',
  'Economy',
  'Sports',
] as const

export type Category = (typeof CATEGORIES)[number]

export interface AdapterRequest {
  /**
   * Upstream URL. May contain date variables. A list of URLs is only allowed
   * with `jq`: jqp fetches them all and the filter receives an array of the
   * responses in the same order.
   */
  url: string | string[]
  /** Query parameters appended to `url`. Values may contain date variables. */
  params?: Record<string, string | number>
  /**
   * Extra request headers. Only honoured when fetching directly; requests
   * that go through jqp cannot carry headers.
   */
  headers?: Record<string, string>
  /** Response body format. jqp also parses CSV on its own. Default `json`. */
  format?: 'json' | 'csv'
  /** Some APIs (openFDA) answer 404 when nothing matches: treat it as no events. */
  notFoundIsEmpty?: boolean
}

export interface Condition {
  /** Item template, e.g. `{{status}}`. */
  value: string
  equals?: string | number | boolean
  in?: Array<string | number>
  notIn?: Array<string | number>
  /** Case-insensitive regular expression the value must match. */
  matches?: string
  /** Case-insensitive regular expression the value must not match. */
  notMatches?: string
  /** `true`: value must be non-empty. `false`: value must be empty. */
  exists?: boolean
}

export interface MapSpec {
  /** Path to the array of items in the (possibly jq-transformed) response. */
  items?: string
  /** Keep only items that pass every condition. */
  where?: Condition[]
  id?: string
  title: string
  /**
   * When the event happens. Accepts epoch seconds/ms, ISO 8601 with or
   * without an offset (without one it is read in the adapter's timezone),
   * `YYYY-MM-DD` / `YYYYMMDD` (an all-day event) and a few other common
   * shapes. Omit for events that only belong to the requested date.
   */
  time?: string
  end?: string
  /** Force all-day events even when `time` carries a time of day. */
  allDay?: boolean
  url?: string
  body?: string
  /** Picture URL shown in the inspector. */
  image?: string
  /** Label → item template. Shown in the inspector. */
  fields?: Record<string, string>
  lat?: string
  lon?: string
}

export interface Adapter {
  /** Unique, kebab-case. */
  id: string
  name: string
  description: string
  /** Human-facing page for the dataset or API documentation. */
  homepage: string
  category: Category
  /** e.g. `Global`, `United States`, `New York City`. */
  region: string
  /** IANA zone used for date variables and offset-less times. Default UTC. */
  timezone?: string
  request: AdapterRequest
  /**
   * Optional jq filter. When present the request goes through jqp
   * (https://github.com/sighrobot/jqp) and `map` applies to jq's output.
   * Use it when a source needs reshaping a mapping can't express. The
   * requested date is available to the filter as `$date` (YYYY-MM-DD).
   */
  jq?: string
  map: MapSpec
  /**
   * `day` (default): drop events outside the requested day in `timezone`.
   * `none`: keep everything the source returns (e.g. "on this day" feeds).
   */
  window?: 'day' | 'none'
  /** Max events to keep. Default 2000. */
  limit?: number
  /** Name of an environment variable that improves (or is needed by) this adapter. */
  key?: { env: string; signup: string; required?: boolean }
  /** Shown in the UI as a caveat, e.g. publication lag. */
  notes?: string
}

export type Field = [label: string, value: string]

export interface SourceEvent {
  id: string
  title: string
  /** Epoch ms. For all-day events: midnight UTC of `date`. */
  start: number
  end?: number
  allDay?: boolean
  url?: string
  body?: string
  image?: string
  fields?: Field[]
  geo?: [lat: number, lon: number]
}

export interface SourceResult {
  adapter: string
  date: string
  events: SourceEvent[]
  /** Events that matched before `limit` was applied. */
  total: number
  truncated: boolean
  /** Upstream URL with secrets redacted. */
  upstream: string
  via: 'direct' | 'jqp'
  fetchedAt: string
  ms: number
}

export interface SourceError {
  adapter: string
  date: string
  error: string
  upstream?: string
}
