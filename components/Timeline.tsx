'use client'

import {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from 'react'
import { addDays, today } from '@/lib/adapter/dates'
import {
  formatHour,
  formatNumber,
  formatShortDate,
  formatTime,
  localDayStart,
} from '@/lib/client/format'
import { firstTileAt, packTiles, type Packed } from '@/lib/client/pack'
import { ColumnStatus } from './ColumnStatus'
import { Icon } from './Icon'
import type { Inspect } from './Inspector'
import type { Column } from './types'

const GUTTER = 64
const COL_MIN = 220
/** Every timed event is a tile this tall: a line of title, a line of time. */
const TILE_H = 32
/** Horizontal offset between overlapping tiles; a tile is two steps wide. */
const LANE_STEP = 52
const MAX_LANES = 20
/** Phones: keep the widest column to about one screen. */
const NARROW_QUERY = '(max-width: 640px)'
const NARROW_LANE_STEP = 44
const NARROW_MAX_LANES = 6

function subscribeNarrow(onChange: () => void) {
  const mq = window.matchMedia(NARROW_QUERY)
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}

function useNarrow() {
  return useSyncExternalStore(
    subscribeNarrow,
    () => window.matchMedia(NARROW_QUERY).matches,
    () => false,
  )
}
/** Tiles are rendered in vertical chunks around the viewport. */
const CHUNK = 400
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

  const narrow = useNarrow()
  const laneStep = narrow ? NARROW_LANE_STEP : LANE_STEP
  const maxLanes = narrow ? NARROW_MAX_LANES : MAX_LANES

  // Pack each column into lanes; a busy column grows wider to fit them.
  const packs = useMemo(
    () =>
      columns.map((c) =>
        packTiles(c.events, rangeStart, hourHeight, TILE_H, maxLanes),
      ),
    [columns, rangeStart, hourHeight, maxLanes],
  )
  const widths = packs.map((p) =>
    Math.max(COL_MIN, (p.lanes + 1) * laneStep + 8),
  )

  // Which part of the body is on screen, in CHUNK-sized steps so scrolling
  // only re-renders when a new chunk comes into view.
  const bodyRef = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<[number, number]>([0, 3])
  useEffect(() => {
    const el = scrollRef.current
    const body = bodyRef.current
    if (!el || !body) return
    let frame = 0
    const measure = () => {
      frame = 0
      const top = el.scrollTop - body.offsetTop
      const from = Math.max(0, Math.floor(top / CHUNK) - 1)
      const to = Math.ceil((top + el.clientHeight) / CHUNK) + 1
      setView((v) => (v[0] === from && v[1] === to ? v : [from, to]))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    el.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])
  const viewTop = view[0] * CHUNK - TILE_H
  const viewBottom = view[1] * CHUNK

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
  // Earliest event of the leftmost column that has any, so the first thing
  // on screen is not an empty stretch above an off-screen column's event.
  const firstTimed = useMemo(() => {
    for (const c of columns) {
      let first = Infinity
      for (const e of c.events)
        if (!e.allDay && e.start < first) first = e.start
      if (Number.isFinite(first)) return first
    }
    return Infinity
  }, [columns])
  // Wait for the leftmost column, whose first event decides where to scroll.
  const anyLoaded = !!columns[0]?.state && columns[0].state.status !== 'loading'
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
    '--gutter': `${GUTTER}px`,
    '--hour': `${hourHeight}px`,
    '--tile-h': `${TILE_H}px`,
    '--grid': `${GUTTER}px ${widths.map((w) => `minmax(${w}px, 1fr)`).join(' ')}`,
    '--grid-min': `${GUTTER + widths.reduce((a, b) => a + b, 0)}px`,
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

      <div className="tl-body" style={{ height }} ref={bodyRef}>
        <div className="tl-gutter">{hourLabels}</div>
        {columns.map((c, i) => (
          <TimelineColumn
            key={c.id}
            column={c}
            pack={packs[i]}
            viewTop={viewTop}
            viewBottom={viewBottom}
            activeId={
              inspectedSource === c.id ? (inspect?.eventId ?? null) : null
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
  pack: Packed
  viewTop: number
  viewBottom: number
  activeId: string | null
  onInspect: (i: Inspect) => void
}

const TimelineColumn = memo(function TimelineColumn({
  column,
  pack,
  viewTop,
  viewBottom,
  activeId,
  onInspect,
}: ColumnProps) {
  const loading =
    column.state?.status === 'loading' && column.events.length === 0
  const { tiles, lanes } = pack
  const from = firstTileAt(tiles, viewTop)
  const to = firstTileAt(tiles, viewBottom)
  const visible = tiles.slice(from, to)
  // Keep the selected tile mounted (and on top) even when it scrolls away.
  const active = activeId
    ? tiles.find((t) => t.event.id === activeId)
    : undefined
  if (active && !visible.includes(active)) visible.push(active)

  return (
    <div
      className={`tl-col ${loading ? 'loading' : ''}`}
      style={{ ...chipStyle(column), '--lanes': lanes } as CSSProperties}
    >
      {visible.map(({ event: e, top, lane }) => (
        <button
          key={e.id}
          className={`chip tile ${activeId === e.id ? 'active' : ''}`}
          style={{ top, '--lane': lane } as CSSProperties}
          onClick={() => onInspect({ sourceId: column.id, eventId: e.id })}
          title={`${formatTime(e.start)} · ${e.title}`}
        >
          <span className="chip-title">{e.title}</span>
          <span className="chip-time">{formatTime(e.start)}</span>
        </button>
      ))}
    </div>
  )
})
