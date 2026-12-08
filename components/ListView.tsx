'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { addDays } from '@/lib/adapter/dates'
import type { SourceEvent } from '@/lib/adapter/types'
import {
  formatHour,
  formatShortDate,
  formatTime,
  localDayStart,
} from '@/lib/client/format'
import { ColumnStatus } from './ColumnStatus'
import type { Inspect } from './Inspector'
import type { Column } from './types'

const HEADER_H = 32
const ROW_H = 36
const OVERSCAN = 8

type Row =
  | { kind: 'header'; key: string; label: string }
  | { kind: 'event'; key: string; event: SourceEvent; column: Column }

interface Props {
  date: string
  columns: Column[]
  inspect: Inspect | null
  onInspect: (i: Inspect) => void
  onRetry: (id: string) => void
}

/** Every event from every source, in time order, grouped by hour. Virtualized. */
export function ListView({
  date,
  columns,
  inspect,
  onInspect,
  onRetry,
}: Props) {
  const rows = useMemo(() => {
    const allDay: Row[] = []
    const timed: Array<{ event: SourceEvent; column: Column }> = []
    for (const column of columns)
      for (const event of column.events) {
        if (event.allDay)
          allDay.push({
            kind: 'event',
            key: `${column.id}:${event.id}`,
            event,
            column,
          })
        else timed.push({ event, column })
      }
    timed.sort((a, b) => a.event.start - b.event.start)

    const dayStart = localDayStart(date)
    const dayEnd = localDayStart(addDays(date, 1))
    const out: Row[] = []
    if (allDay.length)
      out.push({ kind: 'header', key: 'h-all', label: 'All day' }, ...allDay)
    let hour = -1
    for (const { event, column } of timed) {
      const d = new Date(event.start)
      d.setMinutes(0, 0, 0)
      const h = d.getTime()
      if (h !== hour) {
        hour = h
        const off = h < dayStart || h >= dayEnd
        out.push({
          kind: 'header',
          key: `h-${h}`,
          label: `${formatHour(h)}${off ? ` · ${formatShortDate(h)}` : ''}`,
        })
      }
      out.push({
        kind: 'event',
        key: `${column.id}:${event.id}`,
        event,
        column,
      })
    }
    return out
  }, [columns, date])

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
  }, [date])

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

  const activeKey = inspect?.eventId
    ? `${inspect.sourceId}:${inspect.eventId}`
    : null
  const pending = columns.filter((c) => c.state?.status !== 'ok')

  return (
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
      <div className="list-rows" style={{ height: offsets[rows.length] }}>
        {rows.slice(start, end).map((row, i) => {
          const top = offsets[start + i]
          if (row.kind === 'header') {
            return (
              <div
                key={row.key}
                className="list-header"
                style={{ top, height: HEADER_H }}
              >
                {row.label}
              </div>
            )
          }
          const { event, column } = row
          return (
            <button
              key={row.key}
              className={`list-row ${activeKey === row.key ? 'active' : ''}`}
              style={{ top, height: ROW_H }}
              onClick={() =>
                onInspect({ sourceId: column.id, eventId: event.id })
              }
            >
              <span
                className="swatch"
                style={{ background: column.color.bg }}
              />
              <span className="list-time">
                {event.allDay ? '' : formatTime(event.start)}
              </span>
              <span className="list-title">{event.title}</span>
              <span className="list-source">{column.entry.name}</span>
            </button>
          )
        })}
        {rows.length === 0 && pending.length === 0 && (
          <p className="empty-list muted">No events.</p>
        )}
      </div>
    </div>
  )
}
