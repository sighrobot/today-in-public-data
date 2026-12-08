'use client'

import { useDeferredValue, useMemo, useState } from 'react'
import { CATEGORIES } from '@/lib/adapter/types'
import type { CatalogEntry } from '@/lib/client/catalog'
import type { Swatch } from '@/lib/client/colors'
import { formatNumber } from '@/lib/client/format'
import pkg from '@/package.json'
import { Icon } from './Icon'

export interface SourceStatus {
  status: string
  count?: number
  color: Swatch
}

interface Props {
  date: string
  catalog: CatalogEntry[]
  selected: string[]
  status: Map<string, SourceStatus>
  onDate: (d: string) => void
  onToggle: (id: string) => void
  onMove: (id: string, delta: number) => void
  onClear: () => void
  onAddCustom: () => void
  onEditCustom: (id: string) => void
  onDeleteCustom: (id: string) => void
}

function Badge({ s }: { s?: SourceStatus }) {
  if (!s) return null
  if (s.status === 'loading')
    return <span className="spinner" aria-label="loading" />
  if (s.status === 'error')
    return (
      <span
        className="badge badge-error"
        title="This source could not be loaded"
      >
        <Icon name="alert" size={12} />
      </span>
    )
  return <span className="badge">{formatNumber(s.count ?? 0)}</span>
}

export function Sidebar(p: Props) {
  const [search, setSearch] = useState('')
  const q = useDeferredValue(search.trim().toLowerCase())
  const byId = useMemo(
    () => new Map(p.catalog.map((e) => [e.id, e])),
    [p.catalog],
  )

  const groups = useMemo(() => {
    const hit = (e: CatalogEntry) =>
      !q ||
      [e.name, e.description, e.region, e.category, e.id].some((s) =>
        s.toLowerCase().includes(q),
      )
    const order = [...CATEGORIES, 'Custom'] as const
    return order
      .map((cat) => ({
        cat,
        items: p.catalog.filter((e) => e.category === cat && hit(e)),
      }))
      .filter((g) => g.items.length > 0)
  }, [p.catalog, q])

  return (
    <aside className="sidebar">
      {/* Only shown on narrow screens, where the header has no date input. */}
      <label className="sidebar-date">
        <span>Date</span>
        <input
          className="date-input"
          type="date"
          value={p.date}
          min="1900-01-01"
          max="2100-12-31"
          onChange={(e) => e.target.value && p.onDate(e.target.value)}
        />
      </label>

      <section className="sources">
        {p.selected.length > 0 && (
          <div className="selected-sources">
            <div className="section-title">
              <span>Showing {p.selected.length}</span>
              <button className="link" onClick={p.onClear}>
                Clear
              </button>
            </div>
            <ul>
              {p.selected.map((id, i) => {
                const e = byId.get(id)
                const s = p.status.get(id)
                if (!e) return null
                return (
                  <li key={id} className="selected-source">
                    <span
                      className="swatch"
                      style={{ background: s?.color.bg }}
                    />
                    <span className="selected-name" title={e.description}>
                      {e.name}
                    </span>
                    <Badge s={s} />
                    <span className="row-actions">
                      <button
                        className="icon-button small"
                        onClick={() => p.onMove(id, -1)}
                        disabled={i === 0}
                        aria-label={`Move ${e.name} up`}
                      >
                        <Icon name="chevron-up" size={14} />
                      </button>
                      <button
                        className="icon-button small"
                        onClick={() => p.onMove(id, 1)}
                        disabled={i === p.selected.length - 1}
                        aria-label={`Move ${e.name} down`}
                      >
                        <Icon name="chevron-down" size={14} />
                      </button>
                      <button
                        className="icon-button small"
                        onClick={() => p.onToggle(id)}
                        aria-label={`Hide ${e.name}`}
                      >
                        <Icon name="x" size={14} />
                      </button>
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        <label className="filter source-search">
          <Icon name="search" />
          <input
            type="search"
            placeholder={`Search ${p.catalog.length} sources`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>

        <div className="catalog">
          {groups.map(({ cat, items }) => (
            <details key={cat} open={Boolean(q) || cat !== 'Cities'}>
              <summary>
                {cat} <span className="muted">{items.length}</span>
              </summary>
              <ul>
                {items.map((e) => {
                  const on = p.selected.includes(e.id)
                  return (
                    <li key={e.id} className={on ? 'on' : ''}>
                      <label title={e.description}>
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => p.onToggle(e.id)}
                        />
                        <span className="source-name">{e.name}</span>
                        <span className="tags">
                          {e.usesJq && (
                            <span
                              className="tag"
                              title="Transformed with jq via jqp"
                            >
                              jq
                            </span>
                          )}
                          {e.key && (
                            <span
                              className="tag"
                              title={`Uses ${e.key.env} when set`}
                            >
                              key
                            </span>
                          )}
                          <span className="region">{e.region}</span>
                        </span>
                      </label>
                      {e.custom && (
                        <span className="row-actions">
                          <button
                            className="icon-button small"
                            onClick={() => p.onEditCustom(e.id)}
                            aria-label={`Edit ${e.name}`}
                          >
                            <Icon name="edit" size={14} />
                          </button>
                          <button
                            className="icon-button small"
                            onClick={() => p.onDeleteCustom(e.id)}
                            aria-label={`Delete ${e.name}`}
                          >
                            <Icon name="trash" size={14} />
                          </button>
                        </span>
                      )}
                    </li>
                  )
                })}
              </ul>
            </details>
          ))}
          {groups.length === 0 && (
            <p className="muted pad">No sources match “{search}”.</p>
          )}
        </div>

        <button className="add-source" onClick={p.onAddCustom}>
          <Icon name="plus" /> Add your own source
        </button>
      </section>

      <footer className="sidebar-footer">
        <p className="shortcuts">
          <kbd>←</kbd> <kbd>→</kbd> day · <kbd>T</kbd> today · <kbd>V</kbd> view
          · <kbd>/</kbd> filter
        </p>
        <p>
          Made by{' '}
          <a href="https://abe.sh/" target="_blank" rel="noreferrer">
            @sighrobot
          </a>{' '}
          ·{' '}
          <a
            href="https://github.com/sighrobot/today-in-public-data"
            target="_blank"
            rel="noreferrer"
          >
            v{pkg.version}
          </a>{' '}
          ·{' '}
          <a href="/api/adapters" target="_blank">
            adapters.json
          </a>
        </p>
      </footer>
    </aside>
  )
}
