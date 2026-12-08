'use client'

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { addDays } from '@/lib/adapter/dates'
import type { SourceEvent } from '@/lib/adapter/types'
import {
  formatHour,
  formatNumber,
  formatShortDate,
  formatTime,
  localDayStart,
} from '@/lib/client/format'
import { ColumnStatus } from './ColumnStatus'
import { Icon } from './Icon'
import type { Inspect } from './Inspector'
import type { Column } from './types'

const HEADER_H = 28
const ROW_H = 26
const OVERSCAN = 12
const DETAIL_FIELDS = 3
/** Days with more all-day events than this start with that group collapsed. */
const ALL_DAY_COLLAPSE = 20
const GROUP_KEY = 'tipd:listGroup'

type GroupBy = 'time' | 'source'
type Item = { event: SourceEvent; column: Column }
type Group = { key: string; label: string; color?: string; items: Item[] }
type HeaderRow = {
  kind: 'header'
  key: string
  label: string
  count: number
  color?: string
}
type Row = HeaderRow | ({ kind: 'event'; key: string } & Item)

interface Props {
  date: string
  columns: Column[]
  inspect: Inspect | null
  onInspect: (i: Inspect) => void
  onRetry: (id: string) => void
}

function readGroupBy(): GroupBy {
  try {
    return localStorage.getItem(GROUP_KEY) === 'source' ? 'source' : 'time'
  } catch {
    return 'time'
  }
}

const byStart = (a: Item, b: Item) => a.event.start - b.event.start

function groupByTime(columns: Column[], date: string): Group[] {
  const allDay: Item[] = []
  const timed: Item[] = []
  for (const column of columns)
    for (const event of column.events)
      (event.allDay ? allDay : timed).push({ event, column })
  timed.sort(byStart)

  const dayStart = localDayStart(date)
  const dayEnd = localDayStart(addDays(date, 1))
  const out: Group[] = []
  let current: Group | null = null
  for (const item of timed) {
    const d = new Date(item.event.start)
    d.setMinutes(0, 0, 0)
    const h = d.getTime()
    if (current?.key !== `h-${h}`) {
      const off = h < dayStart || h >= dayEnd
      current = {
        key: `h-${h}`,
        label: `${formatHour(h)}${off ? ` · ${formatShortDate(h)}` : ''}`,
        items: [],
      }
      out.push(current)
    }
    current.items.push(item)
  }
  // All-day events go last: a long block of them would bury the timed ones.
  if (allDay.length) out.push({ key: 'h-all', label: 'All day', items: allDay })
  return out
}

function groupBySource(columns: Column[]): Group[] {
  return columns
    .filter((c) => c.events.length)
    .map((column) => ({
      key: `s-${column.id}`,
      label: column.entry.name,
      color: column.color.bg,
      // All-day events first, then by time.
      items: column.events
        .map((event) => ({ event, column }))
        .sort(
          (a, b) =>
            Number(!a.event.allDay) - Number(!b.event.allDay) || byStart(a, b),
        ),
    }))
}

/**
 * Every event from every source as a dense, virtualized table, grouped by
 * hour or by source. Group headers collapse, and chips hide sources.
 */
export function ListView({
  date,
  columns,
  inspect,
  onInspect,
  onRetry,
}: Props) {
  const [groupBy, setGroupBy] = useState<GroupBy>(readGroupBy)
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set())
  // Collapsed group keys; `null` until a header is clicked, so the all-day
  // default can follow the data.
  const [collapsed, setCollapsed] = useState<ReadonlySet<string> | null>(null)

  useEffect(() => {
    setCollapsed(null)
  }, [date, groupBy])

  const changeGroupBy = (g: GroupBy) => {
    setGroupBy(g)
    try {
      localStorage.setItem(GROUP_KEY, g)
    } catch {}
  }

  const groups = useMemo(() => {
    const shown = columns.filter((c) => !hidden.has(c.id))
    return groupBy === 'source'
      ? groupBySource(shown)
      : groupByTime(shown, date)
  }, [columns, hidden, groupBy, date])

  const closedKeys = useMemo(() => {
    if (collapsed) return collapsed
    const all = groups.find((g) => g.key === 'h-all')
    return new Set(
      all && all.items.length > ALL_DAY_COLLAPSE && groups.length > 1
        ? ['h-all']
        : [],
    )
  }, [collapsed, groups])

  const toggle = (key: string) => {
    const next = new Set(closedKeys)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    setCollapsed(next)
  }

  const rows = useMemo(() => {
    const out: Row[] = []
    for (const g of groups) {
      out.push({
        kind: 'header',
        key: g.key,
        label: g.label,
        count: g.items.length,
        color: g.color,
      })
      if (closedKeys.has(g.key)) continue
      for (const item of g.items)
        out.push({
          kind: 'event',
          key: `${item.column.id}:${item.event.id}`,
          ...item,
        })
    }
    return out
  }, [groups, closedKeys])

  const offsets = useMemo(() => {
    const o = new Float64Array(rows.length + 1)
    for (let i = 0; i < rows.length; i++)
      o[i + 1] = o[i] + (rows[i].kind === 'header' ? HEADER_H : ROW_H)
    return o
  }, [rows])

  const ref = useRef<HTMLDivElement>(null)
  const [viewport, setViewport] = useState({ top: 0, height: 800 })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() =>
        setViewport({ top: el.scrollTop, height: el.clientHeight }),
      )
    }
    update()
    el.addEventListener('scroll', update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => {
      el.removeEventListener('scroll', update)
      ro.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    ref.current?.scrollTo({ top: 0 })
  }, [date, groupBy])

  // Binary search the first visible row.
  let lo = 0
  let hi = rows.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (offsets[mid + 1] <= viewport.top) lo = mid + 1
    else hi = mid
  }
  const start = Math.max(0, lo - OVERSCAN)
  let end = lo
  while (end < rows.length && offsets[end] < viewport.top + viewport.height)
    end++
  end = Math.min(rows.length, end + OVERSCAN)

  // The header of the group at the top of the viewport stays pinned.
  let pinned: HeaderRow | null = null
  for (let i = Math.min(lo, rows.length - 1); i >= 0; i--) {
    const r = rows[i]
    if (r.kind === 'header') {
      if (offsets[i] < viewport.top) pinned = r
      break
    }
  }

  const activeKey = inspect?.eventId
    ? `${inspect.sourceId}:${inspect.eventId}`
    : null
  const pending = columns.filter((c) => c.state?.status !== 'ok')
  const shownCount = groups.reduce((n, g) => n + g.items.length, 0)

  const header = (row: HeaderRow, top?: number) => {
    const closed = closedKeys.has(row.key)
    const isPinned = top === undefined
    return (
      <button
        key={isPinned ? 'pinned' : row.key}
        className={`list-header ${isPinned ? 'pinned' : ''}`}
        style={isPinned ? undefined : { top, height: HEADER_H }}
        onClick={() => toggle(row.key)}
        aria-expanded={!closed}
      >
        <span className={`list-caret ${closed ? 'closed' : ''}`}>
          <Icon name="chevron-down" size={12} />
        </span>
        {row.color && (
          <span className="swatch" style={{ background: row.color }} />
        )}
        <span className="list-header-label">{row.label}</span>
        <span className="list-header-count">{formatNumber(row.count)}</span>
      </button>
    )
  }

  return (
    <div className="list-wrap">
      <div className="list-toolbar">
        <div className="segmented small" role="group" aria-label="Group by">
          {(['time', 'source'] as const).map((g) => (
            <button
              key={g}
              className={groupBy === g ? 'active' : ''}
              onClick={() => changeGroupBy(g)}
            >
              {/* "By" is dropped on narrow screens with the other segmented labels. */}
              <span>By </span>
              {g === 'time' ? 'time' : 'source'}
            </button>
          ))}
        </div>
        <div className="list-chips">
          {columns.map((c) => {
            const off = hidden.has(c.id)
            return (
              <button
                key={c.id}
                className={`list-chip ${off ? 'off' : ''}`}
                style={{ '--chip-bg': c.color.bg } as CSSProperties}
                aria-pressed={!off}
                title={`${off ? 'Show' : 'Hide'} ${c.entry.name} in the list`}
                onClick={() =>
                  setHidden((h) => {
                    const next = new Set(h)
                    if (off) next.delete(c.id)
                    else next.add(c.id)
                    return next
                  })
                }
              >
                <span className="swatch" />
                <span className="list-chip-name">{c.entry.name}</span>
                <span className="list-chip-count">
                  {formatNumber(c.events.length)}
                </span>
              </button>
            )
          })}
        </div>
        {hidden.size > 0 && (
          <span className="list-shown muted">
            {formatNumber(shownCount)} shown
          </span>
        )}
      </div>

      <div className="list-view" ref={ref}>
        {pending.length > 0 && (
          <div className="list-status">
            {pending.map((c) => (
              <div key={c.id} className="list-status-row">
                <span className="swatch" style={{ background: c.color.bg }} />
                <span>{c.entry.name}</span>
                <ColumnStatus column={c} onRetry={() => onRetry(c.id)} />
              </div>
            ))}
          </div>
        )}
        {pinned && header(pinned)}
        <div
          className={`list-rows by-${groupBy}`}
          style={{ height: offsets[rows.length] }}
        >
          {rows.slice(start, end).map((row, i) => {
            const top = offsets[start + i]
            if (row.kind === 'header') return header(row, top)
            const { event, column } = row
            const details = event.fields?.slice(0, DETAIL_FIELDS) ?? []
            return (
              <button
                key={row.key}
                className={`list-row ${activeKey === row.key ? 'active' : ''}`}
                style={{ top, height: ROW_H }}
                onClick={() =>
                  onInspect({ sourceId: column.id, eventId: event.id })
                }
                title={event.title}
              >
                <span className="list-time">
                  {event.allDay ? (
                    <span className="muted">all day</span>
                  ) : (
                    formatTime(event.start)
                  )}
                </span>
                <span className="list-source">
                  <span
                    className="swatch"
                    style={{ background: column.color.bg }}
                  />
                  <span className="list-source-name">{column.entry.name}</span>
                </span>
                <span className="list-title">{event.title}</span>
                <span className="list-details">
                  {details.map(([label, value]) => (
                    <span key={label}>
                      <span className="list-detail-label">{label}</span> {value}
                    </span>
                  ))}
                </span>
              </button>
            )
          })}
          {rows.length === 0 && pending.length === 0 && (
            <p className="empty-list muted">
              {hidden.size ? 'All sources are hidden.' : 'No events.'}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
