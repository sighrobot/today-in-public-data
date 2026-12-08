'use client'

import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { DEFAULT_SOURCES } from '@/adapters/defaults'
import { addDays, isDateString, today } from '@/lib/adapter/dates'
import type { Adapter, SourceEvent } from '@/lib/adapter/types'
import { toCatalogEntry, type CatalogEntry } from '@/lib/client/catalog'
import { swatch } from '@/lib/client/colors'
import { formatTitleDate } from '@/lib/client/format'
import {
  getEntry,
  load,
  prefetch,
  registerCustomAdapters,
  useStoreVersion,
} from '@/lib/client/store'
import dynamic from 'next/dynamic'
import { CustomAdapterDialog } from './CustomAdapterDialog'
import { Header } from './Header'
import { Inspector, type Inspect } from './Inspector'
import { ListView } from './ListView'
import { Sidebar } from './Sidebar'
import { Timeline } from './Timeline'
import { VIEWS, type Column, type View } from './types'

// The map library is large: only load it when the map is opened.
const MapView = dynamic(() => import('./MapView'), {
  ssr: false,
  loading: () => <div className="map-view map-loading">Loading map…</div>,
})

const LS_SOURCES = 'tipd:sources'
const LS_VIEW = 'tipd:view'
const LS_CUSTOM = 'tipd:custom'
const LS_ZOOM = 'tipd:zoom'
export const HOUR_HEIGHTS = [28, 44, 64, 96, 144]

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

interface UrlState {
  date: string
  sources: string[] | null
  view: View | null
}

function readUrl(): UrlState {
  const p = new URLSearchParams(window.location.search)
  const date = p.get('date')
  const s = p.get('s')
  const view = p.get('view')
  return {
    date: date && isDateString(date) ? date : today(),
    sources: s ? s.split(',').filter(Boolean) : null,
    view: VIEWS.includes(view as View) ? (view as View) : null,
  }
}

function writeUrl(
  state: { date: string; sources: string[]; view: View },
  push: boolean,
) {
  const p = new URLSearchParams()
  if (state.date !== today()) p.set('date', state.date)
  p.set('s', state.sources.join(','))
  if (state.view !== 'timeline') p.set('view', state.view)
  const url = `${window.location.pathname}?${p.toString().replace(/%2C/g, ',')}`
  if (url === `${window.location.pathname}${window.location.search}`) return
  if (push) window.history.pushState(null, '', url)
  else window.history.replaceState(null, '', url)
}

function matches(e: SourceEvent, q: string) {
  if (e.title.toLowerCase().includes(q)) return true
  if (e.body?.toLowerCase().includes(q)) return true
  return e.fields?.some(([, v]) => v.toLowerCase().includes(q)) ?? false
}

export default function App({ catalog }: { catalog: CatalogEntry[] }) {
  const [customs, setCustoms] = useState<Adapter[]>(() =>
    readJson<Adapter[]>(LS_CUSTOM, []),
  )
  // Register synchronously so the first load already knows about them.
  useMemo(() => registerCustomAdapters(customs), [customs])

  const allCatalog = useMemo(
    () => [...catalog, ...customs.map((c) => toCatalogEntry(c, true))],
    [catalog, customs],
  )
  const byId = useMemo(
    () => new Map(allCatalog.map((e) => [e.id, e])),
    [allCatalog],
  )

  const initial = useMemo(readUrl, [])
  const [date, setDate] = useState(initial.date)
  const [selected, setSelected] = useState<string[]>(() =>
    (initial.sources ?? readJson<string[]>(LS_SOURCES, DEFAULT_SOURCES)).filter(
      (id) => byId.has(id),
    ),
  )
  const [view, setView] = useState<View>(() => {
    const saved = readJson<View>(LS_VIEW, 'timeline')
    return initial.view ?? (VIEWS.includes(saved) ? saved : 'timeline')
  })
  const [zoom, setZoom] = useState(() => readJson<number>(LS_ZOOM, 2))
  const [inspect, setInspect] = useState<Inspect | null>(null)
  const [query, setQuery] = useState('')
  const [drawer, setDrawer] = useState(false)
  const [dialog, setDialog] = useState<{ adapter?: Adapter } | null>(null)
  const deferredQuery = useDeferredValue(query.trim().toLowerCase())
  const version = useStoreVersion()

  // --- persistence & URL ----------------------------------------------------
  const lastDate = useRef(date)
  useEffect(() => {
    writeUrl({ date, sources: selected, view }, lastDate.current !== date)
    lastDate.current = date
    localStorage.setItem(LS_SOURCES, JSON.stringify(selected))
    localStorage.setItem(LS_VIEW, JSON.stringify(view))
  }, [date, selected, view])

  useEffect(() => localStorage.setItem(LS_ZOOM, JSON.stringify(zoom)), [zoom])

  useEffect(() => {
    const onPop = () => {
      const s = readUrl()
      lastDate.current = s.date
      setDate(s.date)
      if (s.sources) setSelected(s.sources.filter((id) => byId.has(id)))
      if (s.view) setView(s.view)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [byId])

  useEffect(() => {
    document.title = `${formatTitleDate(date)} – Today in Public Data`
  }, [date])

  // --- data -----------------------------------------------------------------
  useEffect(() => {
    for (const id of selected) load(id, date)
  }, [selected, date])

  const columns: Column[] = useMemo(() => {
    void version
    return selected
      .filter((id) => byId.has(id))
      .map((id, i) => {
        const state = getEntry(id, date)
        const all = state?.status === 'ok' ? state.result.events : []
        const events = deferredQuery
          ? all.filter((e) => matches(e, deferredQuery))
          : all
        return { id, entry: byId.get(id)!, color: swatch(i), state, events }
      })
  }, [selected, byId, date, version, deferredQuery])

  const eventCount = columns.reduce((n, c) => n + c.events.length, 0)
  const loadingCount = columns.filter(
    (c) => !c.state || c.state.status === 'loading',
  ).length

  // --- actions --------------------------------------------------------------
  const goTo = useCallback((d: string) => {
    if (!isDateString(d)) return
    setDate(d)
    setInspect(null)
  }, [])

  const shiftDay = useCallback(
    (n: number) => goTo(addDays(date, n)),
    [date, goTo],
  )

  const toggleSource = useCallback((id: string) => {
    setSelected((s) =>
      s.includes(id) ? s.filter((x) => x !== id) : [...s, id],
    )
    setInspect((i) => (i && i.sourceId === id ? null : i))
  }, [])

  const moveSource = useCallback((id: string, delta: number) => {
    setSelected((s) => {
      const i = s.indexOf(id)
      const j = i + delta
      if (i === -1 || j < 0 || j >= s.length) return s
      const next = [...s]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })
  }, [])

  const saveCustom = useCallback(
    (adapter: Adapter, replacing?: string) => {
      setCustoms((list) => {
        const next = [
          ...list.filter((a) => a.id !== replacing && a.id !== adapter.id),
          adapter,
        ]
        localStorage.setItem(LS_CUSTOM, JSON.stringify(next))
        registerCustomAdapters(next)
        return next
      })
      setSelected((s) => {
        const without = s.filter((id) => id !== replacing)
        return without.includes(adapter.id) ? without : [...without, adapter.id]
      })
      load(adapter.id, date, { force: true })
      setDialog(null)
    },
    [date],
  )

  const deleteCustom = useCallback((id: string) => {
    setCustoms((list) => {
      const next = list.filter((a) => a.id !== id)
      localStorage.setItem(LS_CUSTOM, JSON.stringify(next))
      return next
    })
    setSelected((s) => s.filter((x) => x !== id))
  }, [])

  // --- keyboard -------------------------------------------------------------
  const filterRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (
        t.closest('input, textarea, select, dialog, [contenteditable]') ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      ) {
        if (e.key === 'Escape' && t === filterRef.current) {
          setQuery('')
          filterRef.current?.blur()
        }
        return
      }
      switch (e.key) {
        case 'ArrowLeft':
          shiftDay(-1)
          break
        case 'ArrowRight':
          shiftDay(1)
          break
        case 't':
          goTo(today())
          break
        case 'v':
          setView((v) => VIEWS[(VIEWS.indexOf(v) + 1) % VIEWS.length])
          break
        case '/':
          e.preventDefault()
          filterRef.current?.focus()
          break
        case '+':
        case '=':
          setZoom((z) => Math.min(z + 1, HOUR_HEIGHTS.length - 1))
          break
        case '-':
          setZoom((z) => Math.max(z - 1, 0))
          break
        case 'Escape':
          setInspect(null)
          setDrawer(false)
          break
        default:
          return
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shiftDay, goTo])

  const statusById = useMemo(() => {
    const m = new Map<
      string,
      { status: string; count?: number; color: ReturnType<typeof swatch> }
    >()
    for (const c of columns) {
      m.set(c.id, {
        status: c.state?.status ?? 'loading',
        count: c.state?.status === 'ok' ? c.state.result.total : undefined,
        color: c.color,
      })
    }
    return m
  }, [columns])

  return (
    <div
      className={`app ${drawer ? 'drawer-open' : ''} ${inspect ? 'inspector-open' : ''}`}
    >
      <Header
        date={date}
        view={view}
        zoom={zoom}
        maxZoom={HOUR_HEIGHTS.length - 1}
        eventCount={eventCount}
        loadingCount={loadingCount}
        query={query}
        filterRef={filterRef}
        onQuery={setQuery}
        onDate={goTo}
        onShift={shiftDay}
        onToday={() => goTo(today())}
        onView={setView}
        onZoom={setZoom}
        onMenu={() => setDrawer((d) => !d)}
        onPrefetch={(n) => prefetch(selected, addDays(date, n))}
      />
      <div className="app-body">
        <Sidebar
          date={date}
          catalog={allCatalog}
          selected={selected}
          status={statusById}
          // Leave the drawer open: phone date pickers report every change
          // while the wheels spin.
          onDate={goTo}
          onToggle={toggleSource}
          onMove={moveSource}
          onClear={() => setSelected([])}
          onAddCustom={() => setDialog({})}
          onEditCustom={(id) =>
            setDialog({ adapter: customs.find((a) => a.id === id) })
          }
          onDeleteCustom={deleteCustom}
        />
        <div className="drawer-scrim" onClick={() => setDrawer(false)} />
        <main className="main">
          {columns.length === 0 ? (
            <div className="empty">
              <h2>Pick some data sources</h2>
              <p>
                Choose from {catalog.length} public data sources in the sidebar,
                or{' '}
                <button
                  className="link"
                  onClick={() => setSelected(DEFAULT_SOURCES)}
                >
                  start with a few favorites
                </button>
                .
              </p>
            </div>
          ) : view === 'timeline' ? (
            <Timeline
              date={date}
              columns={columns}
              hourHeight={HOUR_HEIGHTS[zoom]}
              inspect={inspect}
              onInspect={setInspect}
              onRetry={(id) => load(id, date, { force: true })}
              onRemove={toggleSource}
            />
          ) : view === 'map' ? (
            <MapView
              date={date}
              columns={columns}
              inspect={inspect}
              onInspect={setInspect}
            />
          ) : (
            <ListView
              date={date}
              columns={columns}
              inspect={inspect}
              onInspect={setInspect}
              onRetry={(id) => load(id, date, { force: true })}
            />
          )}
        </main>
        <Inspector inspect={inspect} columns={columns} onInspect={setInspect} />
      </div>
      {dialog && (
        <CustomAdapterDialog
          date={date}
          initial={dialog.adapter}
          builtIns={catalog}
          onSave={saveCustom}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  )
}
