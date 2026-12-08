'use client'

import { useSyncExternalStore } from 'react'
import { runAdapter } from '@/lib/adapter/run'
import type { Adapter, SourceError, SourceResult } from '@/lib/adapter/types'

export type Entry =
  | { status: 'loading' }
  | { status: 'ok'; result: SourceResult }
  | { status: 'error'; error: SourceError }

const cache = new Map<string, Entry>()
const listeners = new Set<() => void>()
let version = 0

const keyOf = (id: string, date: string) => `${id}|${date}`

function set(key: string, entry: Entry) {
  cache.set(key, entry)
  version++
  for (const l of listeners) l()
}

const customAdapters = new Map<string, Adapter>()

/** Custom adapters run in the browser, through jqp (which allows CORS). */
export function registerCustomAdapters(list: Adapter[]) {
  customAdapters.clear()
  for (const a of list) customAdapters.set(a.id, a)
}

async function fetchEntry(id: string, date: string): Promise<Entry> {
  const custom = customAdapters.get(id)
  if (custom) {
    try {
      const result = await runAdapter(custom, { date, alwaysViaJqp: true })
      return { status: 'ok', result }
    } catch (e) {
      const err = e as Error & { upstream?: string }
      return {
        status: 'error',
        error: {
          adapter: id,
          date,
          error: err.message,
          upstream: err.upstream,
        },
      }
    }
  }
  try {
    const res = await fetch(
      `/api/events/${encodeURIComponent(id)}?date=${date}`,
    )
    const body = await res.json()
    return res.ok
      ? { status: 'ok', result: body }
      : { status: 'error', error: body }
  } catch (e) {
    return {
      status: 'error',
      error: {
        adapter: id,
        date,
        error: `network error: ${(e as Error).message}`,
      },
    }
  }
}

/** Start loading a source for a date unless it is cached or in flight. */
export function load(id: string, date: string, { force = false } = {}) {
  const key = keyOf(id, date)
  const existing = cache.get(key)
  if (existing && !force && existing.status !== 'error') return
  set(key, { status: 'loading' })
  fetchEntry(id, date).then((entry) => set(key, entry))
}

/** Warm the cache (e.g. on hover over "next day") without blocking anything. */
export function prefetch(ids: string[], date: string) {
  for (const id of ids) if (!cache.has(keyOf(id, date))) load(id, date)
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** Subscribe to the store; returns a counter that changes on every update. */
export function useStoreVersion() {
  return useSyncExternalStore(
    subscribe,
    () => version,
    () => 0,
  )
}

export function getEntry(id: string, date: string): Entry | undefined {
  return cache.get(keyOf(id, date))
}
