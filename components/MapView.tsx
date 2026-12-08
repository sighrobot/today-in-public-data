'use client'

import 'maplibre-gl/dist/maplibre-gl.css'
import maplibregl, {
  type GeoJSONSource,
  type LngLatBoundsLike,
  type Map as MapLibreMap,
  type StyleSpecification,
} from 'maplibre-gl'
import { useEffect, useMemo, useRef, useState } from 'react'
import { addDays } from '@/lib/adapter/dates'
import {
  formatHour,
  formatNumber,
  formatTime,
  localDayStart,
} from '@/lib/client/format'
import type { Inspect } from './Inspector'
import type { Column } from './types'

/** Free vector basemap, no key needed: https://openfreemap.org */
const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron'
/** Used when the basemap can't be loaded, so the points still show. */
const BLANK_STYLE: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [
    {
      id: 'background',
      type: 'background',
      paint: { 'background-color': '#eef0f3' },
    },
  ],
}
const HOUR = 3_600_000

interface Props {
  date: string
  columns: Column[]
  inspect: Inspect | null
  onInspect: (i: Inspect | null) => void
}

interface Point {
  key: string
  sourceId: string
  eventId: string
  title: string
  start: number
  allDay: boolean
  color: string
  /** Higher draws on top: earlier sources in the sidebar win. */
  order: number
  lon: number
  lat: number
}

/**
 * Bounds of the points. If shifting western longitudes by 360° gives a
 * narrower box, the points straddle the date line (e.g. the Aleutians), so
 * use that box instead of one that spans the whole world.
 */
function boundsOf(points: Point[]): LngLatBoundsLike {
  let s = 90
  let n = -90
  let w = 180
  let e = -180
  let w2 = 360
  let e2 = 0
  for (const p of points) {
    s = Math.min(s, p.lat)
    n = Math.max(n, p.lat)
    w = Math.min(w, p.lon)
    e = Math.max(e, p.lon)
    const shifted = p.lon < 0 ? p.lon + 360 : p.lon
    w2 = Math.min(w2, shifted)
    e2 = Math.max(e2, shifted)
  }
  return e2 - w2 < e - w
    ? [
        [w2, s],
        [e2, n],
      ]
    : [
        [w, s],
        [e, n],
      ]
}

async function loadStyle(): Promise<StyleSpecification | string> {
  try {
    const res = await fetch(STYLE_URL, { signal: AbortSignal.timeout(6000) })
    if (res.ok) return STYLE_URL
  } catch {}
  return BLANK_STYLE
}

/** Every event with coordinates, on a map, with an hour histogram to filter by time. */
export default function MapView({ date, columns, inspect, onInspect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const popupRef = useRef<maplibregl.Popup | null>(null)
  const [ready, setReady] = useState(false)
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set())
  const [hours, setHours] = useState<[number, number] | null>(null)
  // The legend starts collapsed on phones, where it would cover the map.
  const [legendOpen, setLegendOpen] = useState(
    () => !window.matchMedia('(max-width: 640px)').matches,
  )
  const onInspectRef = useRef(onInspect)
  onInspectRef.current = onInspect

  useEffect(() => setHours(null), [date])

  const points = useMemo(() => {
    const out: Point[] = []
    for (const [i, c] of columns.entries()) {
      if (hidden.has(c.id)) continue
      for (const e of c.events)
        if (e.geo)
          out.push({
            key: `${c.id}:${e.id}`,
            sourceId: c.id,
            eventId: e.id,
            title: e.title,
            start: e.start,
            allDay: !!e.allDay,
            color: c.color.bg,
            order: -i,
            lat: e.geo[0],
            lon: e.geo[1],
          })
    }
    return out
  }, [columns, hidden])

  // Hour bins for the strip: the local day, stretched to fit timed events
  // that fall outside it (e.g. UTC-based sources).
  const bins = useMemo(() => {
    let lo = localDayStart(date)
    let hi = localDayStart(addDays(date, 1))
    for (const p of points)
      if (!p.allDay) {
        if (p.start < lo) lo = p.start
        if (p.start >= hi) hi = p.start + 1
      }
    const first = new Date(lo)
    first.setMinutes(0, 0, 0)
    const start = first.getTime()
    const n = Math.ceil((hi - start) / HOUR)
    const counts = new Array<number>(n).fill(0)
    for (const p of points)
      if (!p.allDay) counts[Math.floor((p.start - start) / HOUR)]++
    return { start, counts, max: Math.max(1, ...counts) }
  }, [points, date])

  const shown = useMemo(() => {
    if (!hours) return points
    const from = bins.start + hours[0] * HOUR
    const to = bins.start + (hours[1] + 1) * HOUR
    return points.filter((p) => !p.allDay && p.start >= from && p.start < to)
  }, [points, hours, bins.start])

  const activeKey = inspect?.eventId
    ? `${inspect.sourceId}:${inspect.eventId}`
    : ''

  // Create the map once.
  useEffect(() => {
    let cancelled = false
    let map: MapLibreMap | null = null
    const container = containerRef.current
    if (!container) return
    const ro = new ResizeObserver(() => map?.resize())
    ro.observe(container)

    loadStyle().then((style) => {
      if (cancelled) return
      map = new maplibregl.Map({
        container,
        style,
        center: [0, 20],
        zoom: 1,
        attributionControl: { compact: true },
        dragRotate: false,
        // The arrow keys change the day app-wide; don't also pan the map.
        keyboard: false,
        pitchWithRotate: false,
      })
      map.touchZoomRotate.disableRotation()
      map.addControl(
        new maplibregl.NavigationControl({ showCompass: false }),
        'top-right',
      )
      mapRef.current = map

      const popup = new maplibregl.Popup({
        closeButton: false,
        closeOnClick: false,
        offset: 10,
        className: 'map-popup',
      })
      popupRef.current = popup

      map.on('load', () => {
        const m = map!
        m.addSource('events', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        })
        m.addLayer({
          id: 'events',
          type: 'circle',
          source: 'events',
          layout: { 'circle-sort-key': ['get', 'order'] },
          paint: {
            'circle-color': ['get', 'color'],
            'circle-radius': [
              'interpolate',
              ['linear'],
              ['zoom'],
              1,
              3.5,
              6,
              5,
              12,
              7,
            ],
            'circle-opacity': 0.85,
            'circle-stroke-color': '#fff',
            'circle-stroke-width': 1,
          },
        })
        m.addLayer({
          id: 'events-active',
          type: 'circle',
          source: 'events',
          filter: ['==', ['get', 'key'], ''],
          paint: {
            'circle-color': ['get', 'color'],
            'circle-radius': 9,
            'circle-stroke-color': '#111',
            'circle-stroke-width': 3,
          },
        })

        m.on('mouseenter', 'events', () => {
          m.getCanvas().style.cursor = 'pointer'
        })
        m.on('mousemove', 'events', (e) => {
          const f = e.features?.[0]
          if (!f) return
          const props = f.properties as { title: string; label: string }
          const el = document.createElement('div')
          const title = document.createElement('strong')
          title.textContent = props.title
          const meta = document.createElement('span')
          const more = (e.features?.length ?? 1) - 1
          meta.textContent =
            props.label + (more > 0 ? ` · +${more} more here` : '')
          el.append(title, meta)
          popup.setLngLat(e.lngLat).setDOMContent(el).addTo(m)
        })
        m.on('mouseleave', 'events', () => {
          m.getCanvas().style.cursor = ''
          popup.remove()
        })
        m.on('click', 'events', (e) => {
          const f = e.features?.[0]
          if (!f) return
          const { sourceId, eventId } = f.properties as {
            sourceId: string
            eventId: string
          }
          onInspectRef.current({ sourceId, eventId: String(eventId) })
        })
        setReady(true)
      })
    })

    return () => {
      cancelled = true
      ro.disconnect()
      map?.remove()
      mapRef.current = null
    }
  }, [])

  // Push points to the map.
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    // A popup from before would describe an event that may be gone.
    popupRef.current?.remove()
    const source = map.getSource<GeoJSONSource>('events')
    source?.setData({
      type: 'FeatureCollection',
      features: shown.map((p) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
        properties: {
          key: p.key,
          sourceId: p.sourceId,
          eventId: p.eventId,
          title: p.title,
          color: p.color,
          order: p.order,
          label: `${p.allDay ? 'All day' : formatTime(p.start)} · ${
            columns.find((c) => c.id === p.sourceId)?.entry.name ?? ''
          }`,
        },
      })),
    })
  }, [ready, shown, columns])

  // Fit the view to the points when the map opens or the sources change,
  // until every source has loaded or the user moves the map. Changing the
  // date keeps the view, so the same place can be compared day to day.
  const fitKey = columns.map((c) => c.id).join(',')
  const fit = useRef({ key: '', done: false, userMoved: false })
  const allLoaded = columns.every((c) => c.state?.status !== 'loading')
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const onMove = (e: { originalEvent?: unknown }) => {
      if (e.originalEvent) fit.current.userMoved = true
    }
    map.on('movestart', onMove)
    return () => {
      map.off('movestart', onMove)
    }
  }, [ready])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const f = fit.current
    if (f.key !== fitKey) {
      fit.current = { key: fitKey, done: false, userMoved: false }
    }
    if (fit.current.done || fit.current.userMoved || points.length === 0) return
    map.fitBounds(boundsOf(points), {
      padding: 60,
      maxZoom: 12,
      duration: 0,
    })
    if (allLoaded) fit.current.done = true
  }, [ready, fitKey, points, allLoaded])

  // Ring the inspected event, and bring it into view if it is off screen.
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    map.setFilter('events-active', ['==', ['get', 'key'], activeKey])
    const p = activeKey && shown.find((x) => x.key === activeKey)
    if (p && !map.getBounds().contains([p.lon, p.lat])) {
      map.easeTo({ center: [p.lon, p.lat], duration: 400 })
    }
  }, [ready, activeKey, shown])

  // Hour strip: click an hour, or drag across several, to filter.
  const drag = useRef<number | null>(null)
  useEffect(() => {
    const up = () => {
      drag.current = null
    }
    window.addEventListener('pointerup', up)
    return () => window.removeEventListener('pointerup', up)
  }, [])
  const pickHour = (i: number) => {
    if (hours && hours[0] === i && hours[1] === i) setHours(null)
    else setHours([i, i])
    drag.current = i
  }
  const extendHour = (i: number) => {
    if (drag.current === null) return
    setHours([Math.min(drag.current, i), Math.max(drag.current, i)])
  }

  const mappedBySource = useMemo(() => {
    const m = new Map<string, number>()
    for (const c of columns)
      m.set(
        c.id,
        c.events.reduce((n, e) => n + (e.geo ? 1 : 0), 0),
      )
    return m
  }, [columns])

  const rangeLabel = hours
    ? `${formatHour(bins.start + hours[0] * HOUR)} – ${formatHour(
        bins.start + (hours[1] + 1) * HOUR,
      )}`
    : 'All day'

  return (
    <div className="map-view">
      <div className="map-canvas" ref={containerRef} />

      <details
        className="map-legend"
        open={legendOpen}
        onToggle={(e) => setLegendOpen(e.currentTarget.open)}
      >
        <summary>
          {formatNumber(shown.length)} on map
          {hours && <span className="muted"> · {rangeLabel}</span>}
        </summary>
        <ul>
          {columns.map((c) => {
            const mapped = mappedBySource.get(c.id) ?? 0
            const off = hidden.has(c.id)
            const loading = c.state?.status === 'loading'
            return (
              <li key={c.id}>
                <button
                  className={`map-legend-item ${off ? 'off' : ''}`}
                  disabled={mapped === 0}
                  aria-pressed={!off}
                  title={
                    mapped === 0
                      ? `${c.entry.name} has no locations`
                      : `${off ? 'Show' : 'Hide'} ${c.entry.name}`
                  }
                  onClick={() =>
                    setHidden((h) => {
                      const next = new Set(h)
                      if (off) next.delete(c.id)
                      else next.add(c.id)
                      return next
                    })
                  }
                >
                  <span
                    className="swatch"
                    style={{ background: mapped ? c.color.bg : 'transparent' }}
                  />
                  <span className="map-legend-name">{c.entry.name}</span>
                  <span className="muted">
                    {loading
                      ? '…'
                      : c.state?.status === 'error'
                        ? 'failed'
                        : mapped
                          ? formatNumber(mapped)
                          : 'no locations'}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </details>

      <div className="map-hours" aria-label="Filter by hour">
        <div className="map-hours-head">
          <span>{rangeLabel}</span>
          {hours && (
            <button className="link" onClick={() => setHours(null)}>
              Show all hours
            </button>
          )}
        </div>
        <div className="map-hours-bars">
          {bins.counts.map((n, i) => {
            const t = bins.start + i * HOUR
            const on = !hours || (i >= hours[0] && i <= hours[1])
            return (
              <button
                key={t}
                className={`map-hour ${on ? 'on' : ''}`}
                title={`${formatHour(t)} · ${formatNumber(n)} events`}
                onPointerDown={(e) => {
                  e.preventDefault()
                  pickHour(i)
                }}
                onPointerEnter={() => extendHour(i)}
              >
                <span
                  className="map-hour-bar"
                  style={{
                    height: `${n ? Math.max(8, (n / bins.max) * 100) : 0}%`,
                  }}
                />
                {new Date(t).getHours() % 6 === 0 && (
                  <span className="map-hour-label">{formatHour(t)}</span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
