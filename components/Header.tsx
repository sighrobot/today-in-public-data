'use client'

import type { RefObject } from 'react'
import { formatLongDate, formatNumber } from '@/lib/client/format'
import { Icon } from './Icon'
import type { View } from './types'

interface Props {
  date: string
  view: View
  zoom: number
  maxZoom: number
  eventCount: number
  loadingCount: number
  query: string
  filterRef: RefObject<HTMLInputElement | null>
  onQuery: (q: string) => void
  onDate: (d: string) => void
  onShift: (n: number) => void
  onToday: () => void
  onView: (v: View) => void
  onZoom: (z: number) => void
  onMenu: () => void
  onPrefetch: (n: number) => void
}

export function Header(p: Props) {
  return (
    <header className="header">
      <button
        className="icon-button menu-button"
        onClick={p.onMenu}
        aria-label="Sources and calendar"
      >
        <Icon name="menu" />
      </button>

      <h1 className="masthead">
        <strong>{formatLongDate(p.date)}</strong> <span>in Public Data</span>
      </h1>

      <nav className="day-nav" aria-label="Change day">
        <button
          className="icon-button"
          onClick={() => p.onShift(-1)}
          onPointerEnter={() => p.onPrefetch(-1)}
          aria-label="Previous day"
          title="Previous day (←)"
        >
          <Icon name="chevron-left" />
        </button>
        <button className="text-button" onClick={p.onToday} title="Today (T)">
          Today
        </button>
        <button
          className="icon-button"
          onClick={() => p.onShift(1)}
          onPointerEnter={() => p.onPrefetch(1)}
          aria-label="Next day"
          title="Next day (→)"
        >
          <Icon name="chevron-right" />
        </button>
        <input
          className="date-input"
          type="date"
          value={p.date}
          min="1900-01-01"
          max="2100-12-31"
          onChange={(e) => e.target.value && p.onDate(e.target.value)}
          aria-label="Pick a date"
        />
      </nav>

      <div className="header-tools">
        <span className="event-count" aria-live="polite">
          {p.loadingCount > 0 && <span className="spinner" aria-hidden />}
          <strong>{formatNumber(p.eventCount)}</strong>{' '}
          {p.eventCount === 1 ? 'event' : 'events'}
        </span>

        <label className="filter">
          <Icon name="search" />
          <input
            ref={p.filterRef}
            type="search"
            placeholder="Filter events"
            value={p.query}
            onChange={(e) => p.onQuery(e.target.value)}
            aria-label="Filter events (/)"
          />
        </label>

        {p.view === 'timeline' && (
          <div className="segmented" role="group" aria-label="Zoom">
            <button
              onClick={() => p.onZoom(Math.max(p.zoom - 1, 0))}
              disabled={p.zoom === 0}
              title="Zoom out (−)"
            >
              <Icon name="minus" />
            </button>
            <button
              onClick={() => p.onZoom(Math.min(p.zoom + 1, p.maxZoom))}
              disabled={p.zoom === p.maxZoom}
              title="Zoom in (+)"
            >
              <Icon name="plus" />
            </button>
          </div>
        )}

        <div className="segmented" role="radiogroup" aria-label="View">
          <button
            role="radio"
            aria-checked={p.view === 'timeline'}
            className={p.view === 'timeline' ? 'active' : ''}
            onClick={() => p.onView('timeline')}
            title="Timeline (V)"
          >
            <Icon name="columns" />
            <span>Timeline</span>
          </button>
          <button
            role="radio"
            aria-checked={p.view === 'list'}
            className={p.view === 'list' ? 'active' : ''}
            onClick={() => p.onView('list')}
            title="List (V)"
          >
            <Icon name="list" />
            <span>List</span>
          </button>
          <button
            role="radio"
            aria-checked={p.view === 'map'}
            className={p.view === 'map' ? 'active' : ''}
            onClick={() => p.onView('map')}
            title="Map (V)"
          >
            <Icon name="map" />
            <span>Map</span>
          </button>
        </div>
      </div>
    </header>
  )
}
