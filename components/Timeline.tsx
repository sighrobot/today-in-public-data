'use client'

import {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { addDays, today } from '@/lib/adapter/dates'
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

const GUTTER = 64
const COL_MIN = 220
const MIN_SLOT_PX = 22
const SLOT_MINUTES = [5, 10, 15, 20, 30, 60]
const ALL_DAY_MAX = 3
const ALL_DAY_ROW = 26
const HOUR = 3_600_000

interface Props {
  date: string
  columns: Column[]
  hourHeight: number
  inspect: Inspect | null
  onInspect: (i: Inspect | null) => void
  onRetry: (id: string) => void
  onRemove: (id: string) => void
}

function floorHour(ms: number) {
  const d = new Date(ms)
  d.setMinutes(0, 0, 0)
  return d.getTime()
}

function ceilHour(ms: number) {
  const f = floorHour(ms)
  return f === ms ? ms : f + HOUR
}

export function Timeline({
  date,
  columns,
  hourHeight,
  inspect,
  onInspect,
  onRetry,
  onRemove,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const dayStart = localDayStart(date)
  const dayEnd = localDayStart(addDays(date, 1))

  // The grid always covers the local day, stretched to fit events that fall
  // outside it (e.g. a UTC-based source viewed from New York).
  const [rangeStart, rangeEnd] = useMemo(() => {
    let lo = dayStart
    let hi = dayEnd
    for (const c of columns)
      for (const e of c.events)
        if (!e.allDay) {
          if (e.start < lo) lo = e.start
          if (e.start >= hi) hi = e.start + 1
        }
    return [floorHour(lo), ceilHour(hi)]
  }, [columns, dayStart, dayEnd])

  const hours = Math.round((rangeEnd - rangeStart) / HOUR)
  const height = hours * hourHeight
  const slotMinutes =
    SLOT_MINUTES.find((m) => (m / 60) * hourHeight >= MIN_SLOT_PX) ?? 60
  const slotPx = (slotMinutes / 60) * hourHeight

  const allDayCounts = columns.map((c) =>
    c.events.reduce((n, e) => n + (e.allDay ? 1 : 0), 0),
  )
  const maxAllDay = Math.max(0, ...allDayCounts)
  const allDayRows =
    maxAllDay === 0
      ? 0
      : Math.min(maxAllDay, ALL_DAY_MAX) + (maxAllDay > ALL_DAY_MAX ? 1 : 0)

  // Current-time marker.
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(t)
  }, [])
  const showNow = date === today() && now >= rangeStart && now < rangeEnd

  // Scroll to the first event (or to now) once per date.
  const scrolledFor = useRef<string | null>(null)
  const firstTimed = useMemo(() => {
    let first = Infinity
    for (const c of columns)
      for (const e of c.events)
        if (!e.allDay && e.start < first) first = e.start
    return first
  }, [columns])
  const anyLoaded = columns.some((c) => c.state && c.state.status !== 'loading')
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el || scrolledFor.current === date || !anyLoaded) return
    scrolledFor.current = date
    const target =
      date === today()
        ? now - 2 * HOUR
        : Number.isFinite(firstTimed)
          ? firstTimed
          : dayStart + 8 * HOUR
    el.scrollTop = Math.max(
      0,
      ((target - rangeStart) / HOUR) * hourHeight - hourHeight / 2,
    )
  }, [date, anyLoaded, firstTimed, rangeStart, hourHeight, now, dayStart])

  // Keep the same moment at the top when zooming.
  const lastHourHeight = useRef(hourHeight)
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (el && lastHourHeight.current !== hourHeight) {
      el.scrollTop = (el.scrollTop * hourHeight) / lastHourHeight.current
    }
    lastHourHeight.current = hourHeight
  }, [hourHeight])

  const gridStyle = {
    '--cols': columns.length,
    '--gutter': `${GUTTER}px`,
    '--col-min': `${COL_MIN}px`,
    '--hour': `${hourHeight}px`,
  } as CSSProperties

  const hourLabels = []
  for (let i = 1; i < hours; i++) {
    const t = rangeStart + i * HOUR
    const off = t < dayStart || t >= dayEnd
    hourLabels.push(
      <span
        key={t}
        className={`hour-label ${off ? 'off-day' : ''}`}
        style={{ top: i * hourHeight }}
      >
        {formatHour(t)}
        {off && <small>{formatShortDate(t)}</small>}
      </span>,
    )
  }

  const inspectedSource = inspect?.sourceId

  return (
    <div className="timeline" ref={scrollRef} style={gridStyle}>
      <div className="tl-head">
        <div className="tl-corner" />
        {columns.map((c) => (
          <div
            key={c.id}
            className="tl-col-head"
            style={{ borderTopColor: c.color.bg }}
          >
            <div className="tl-col-title">
              <span className="tl-col-name" title={c.entry.description}>
                {c.entry.name}
              </span>
              <button
                className="icon-button small"
                onClick={() => onRemove(c.id)}
                aria-label={`Hide ${c.entry.name}`}
              >
                <Icon name="x" size={14} />
              </button>
            </div>
            <ColumnStatus column={c} onRetry={() => onRetry(c.id)} />
          </div>
        ))}
        {allDayRows > 0 && (
          <>
            <div
              className="tl-corner tl-allday-label"
              style={{ height: allDayRows * ALL_DAY_ROW + 8 }}
            >
              all day
            </div>
            {columns.map((c) => (
              <AllDayCell
                key={c.id}
                column={c}
                rows={allDayRows}
                activeId={
                  inspectedSource === c.id ? inspect?.eventId : undefined
                }
                onInspect={onInspect}
              />
            ))}
          </>
        )}
      </div>

      <div className="tl-body" style={{ height }}>
        <div className="tl-gutter">{hourLabels}</div>
        {columns.map((c) => (
          <TimelineColumn
            key={c.id}
            column={c}
            rangeStart={rangeStart}
            slotMinutes={slotMinutes}
            slotPx={slotPx}
            dayStart={dayStart}
            dayEnd={dayEnd}
            hourHeight={hourHeight}
            activeId={
              inspectedSource === c.id ? (inspect?.eventId ?? null) : null
            }
            activeCluster={
              inspectedSource === c.id && !inspect?.eventId
                ? (inspect?.cluster?.key ?? null)
                : null
            }
            onInspect={onInspect}
          />
        ))}
        {showNow && (
          <div
            className="now-line"
            style={{ top: ((now - rangeStart) / HOUR) * hourHeight }}
          />
        )}
      </div>
    </div>
  )
}

function chipStyle(c: Column): CSSProperties {
  return { '--chip-bg': c.color.bg, '--chip-fg': c.color.fg } as CSSProperties
}

const AllDayCell = memo(function AllDayCell({
  column,
  rows,
  activeId,
  onInspect,
}: {
  column: Column
  rows: number
  activeId?: string
  onInspect: (i: Inspect) => void
}) {
  const allDay = useMemo(
    () => column.events.filter((e) => e.allDay),
    [column.events],
  )
  const visible =
    allDay.length > ALL_DAY_MAX ? allDay.slice(0, ALL_DAY_MAX) : allDay
  const rest = allDay.length - visible.length
  return (
    <div
      className="tl-allday"
      style={{ height: rows * ALL_DAY_ROW + 8, ...chipStyle(column) }}
    >
      {visible.map((e) => (
        <button
          key={e.id}
          className={`chip ${activeId === e.id ? 'active' : ''}`}
          onClick={() => onInspect({ sourceId: column.id, eventId: e.id })}
          title={e.title}
        >
          <span className="chip-title">{e.title}</span>
        </button>
      ))}
      {rest > 0 && (
        <button
          className="chip more"
          onClick={() =>
            onInspect({
              sourceId: column.id,
              cluster: {
                key: 'all-day',
                label: `All day · ${column.entry.name}`,
                ids: allDay.map((e) => e.id),
              },
            })
          }
        >
          +{formatNumber(rest)} more
        </button>
      )}
    </div>
  )
})

interface ColumnProps {
  column: Column
  rangeStart: number
  slotMinutes: number
  slotPx: number
  dayStart: number
  dayEnd: number
  hourHeight: number
  activeId: string | null
  activeCluster: string | null
  onInspect: (i: Inspect) => void
}

const TimelineColumn = memo(function TimelineColumn({
  column,
  rangeStart,
  slotMinutes,
  slotPx,
  activeId,
  activeCluster,
  onInspect,
}: ColumnProps) {
  const slots = useMemo(() => {
    const size = slotMinutes * 60_000
    const map = new Map<number, SourceEvent[]>()
    for (const e of column.events) {
      if (e.allDay) continue
      const i = Math.floor((e.start - rangeStart) / size)
      const list = map.get(i)
      if (list) list.push(e)
      else map.set(i, [e])
    }
    return map
  }, [column.events, rangeStart, slotMinutes])

  const tall = slotPx >= 38
  const loading =
    column.state?.status === 'loading' && column.events.length === 0

  return (
    <div
      className={`tl-col ${loading ? 'loading' : ''}`}
      style={chipStyle(column)}
    >
      {[...slots].map(([i, events]) => {
        const key = `slot-${i}`
        const shown = events.length <= 2 ? events : events.slice(0, 1)
        const rest = events.length - shown.length
        return (
          <div
            key={key}
            className="slot"
            style={{ top: i * slotPx, height: slotPx - 2 }}
          >
            {shown.map((e) => (
              <button
                key={e.id}
                className={`chip ${activeId === e.id ? 'active' : ''} ${tall ? 'tall' : ''}`}
                onClick={() =>
                  onInspect({ sourceId: column.id, eventId: e.id })
                }
                title={`${formatTime(e.start)} · ${e.title}`}
              >
                <span className="chip-title">{e.title}</span>
                {tall ? (
                  <span className="chip-time">{formatTime(e.start)}</span>
                ) : null}
              </button>
            ))}
            {rest > 0 && (
              <button
                className={`chip more ${activeCluster === key ? 'active' : ''}`}
                onClick={() =>
                  onInspect({
                    sourceId: column.id,
                    cluster: {
                      key,
                      label: `${formatTime(events[0].start)} · ${column.entry.name}`,
                      ids: events.map((e) => e.id),
                    },
                  })
                }
                title={`${events.length} events from ${formatTime(events[0].start)}`}
              >
                +{formatNumber(rest)}
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
})
