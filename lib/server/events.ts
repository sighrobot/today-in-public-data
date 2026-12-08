import 'server-only'
import { adapterById, adapters } from '@/adapters'
import { addDays, secretNames } from '@/lib/adapter/dates'
import { AdapterError, runAdapter } from '@/lib/adapter/run'
import type { SourceError, SourceResult } from '@/lib/adapter/types'

/** Only environment variables that built-in adapters reference can be read. */
const ALLOWED_SECRETS = new Set(
  adapters.flatMap((a) => {
    const urls = Array.isArray(a.request.url) ? a.request.url : [a.request.url]
    return secretNames(
      [...urls, ...Object.values(a.request.params ?? {})].join(' '),
    )
  }),
)

const USER_AGENT =
  'today-in-public-data/3 (+https://github.com/sighrobot/today-in-public-data)'
const TTL_MS = 5 * 60_000
const MAX_ENTRIES = 500

type Cached = { at: number; promise: Promise<SourceResult> }
const memo = new Map<string, Cached>()

/**
 * Fetch one source for one date. Identical concurrent requests share one
 * upstream call, and results are kept briefly in memory; the CDN does the
 * long-term caching (see `cacheControl`).
 */
export function getEvents(id: string, date: string): Promise<SourceResult> {
  const adapter = adapterById[id]
  if (!adapter)
    return Promise.reject(new AdapterError(`unknown source "${id}"`))
  const key = `${id}|${date}`
  const hit = memo.get(key)
  if (hit && Date.now() - hit.at < TTL_MS) return hit.promise

  const promise = runAdapter(adapter, {
    date,
    secret: (name) =>
      ALLOWED_SECRETS.has(name) ? process.env[name] || undefined : undefined,
    jqpUrl: process.env.JQP_URL || undefined,
    alwaysViaJqp: process.env.TIPD_ALWAYS_VIA_JQP === '1',
    userAgent: USER_AGENT,
  })
  memo.set(key, { at: Date.now(), promise })
  promise.catch(() => memo.delete(key))
  if (memo.size > MAX_ENTRIES) memo.delete(memo.keys().next().value!)
  return promise
}

export function toSourceError(
  id: string,
  date: string,
  e: unknown,
): SourceError {
  const err = e as AdapterError
  return {
    adapter: id,
    date,
    error: err.message ?? String(e),
    upstream: err.upstream,
  }
}

/**
 * Past days rarely change, so they can sit in the CDN for a day and be served
 * stale for a week while revalidating. Recent and future days refresh often.
 */
export function cacheControl(date: string, ok: boolean): string {
  if (!ok) return 'public, max-age=0, s-maxage=60'
  const todayUtc = new Date().toISOString().slice(0, 10)
  if (date < addDays(todayUtc, -7)) {
    return 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800'
  }
  return 'public, max-age=60, s-maxage=600, stale-while-revalidate=3600'
}
