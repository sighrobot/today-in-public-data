'use client'

import { useEffect, useMemo, useRef } from 'react'
import type { SourceEvent } from '@/lib/adapter/types'
import {
  formatFull,
  formatLongDate,
  formatNumber,
  formatRelative,
  formatTime,
} from '@/lib/client/format'
import { Icon } from './Icon'
import type { Column } from './types'

export interface Inspect {
  sourceId: string
  /** The event being shown. */
  eventId?: string
  /** A group of events (a crowded time slot or the all-day overflow). */
  cluster?: { key: string; label: string; ids: string[] }
}

const CLUSTER_CAP = 500

interface Props {
  inspect: Inspect | null
  columns: Column[]
  onInspect: (i: Inspect | null) => void
}

export function Inspector({ inspect, columns, onInspect }: Props) {
  const column = inspect
    ? columns.find((c) => c.id === inspect.sourceId)
    : undefined
  const all = column?.state?.status === 'ok' ? column.state.result.events : []
  const byId = useMemo(() => new Map(all.map((e) => [e.id, e])), [all])
  const event = inspect?.eventId ? byId.get(inspect.eventId) : undefined

  // The list we step through with ←/→ inside the inspector: the cluster if
  // there is one, otherwise the column (as filtered).
  const sequence = useMemo(() => {
    if (!column) return []
    if (inspect?.cluster) return inspect.cluster.ids
    return column.events.map((e) => e.id)
  }, [column, inspect?.cluster])
  const index = event ? sequence.indexOf(event.id) : -1

  const step = (d: number) => {
    const id = sequence[index + d]
    if (id && inspect) onInspect({ ...inspect, eventId: id })
  }

  const panelRef = useRef<HTMLElement>(null)
  useEffect(() => {
    panelRef.current?.scrollTo({ top: 0 })
  }, [inspect?.eventId, inspect?.cluster?.key])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, dialog')) return
      if (e.key === 'j') step(1)
      if (e.key === 'k') step(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const open = Boolean(inspect && column && (event || inspect.cluster))

  return (
    <aside
      ref={panelRef}
      className={`inspector ${open ? 'open' : ''}`}
      aria-hidden={!open}
    >
      {open && column && (
        <>
          <header className="inspector-head">
            <span
              className="source-pill"
              style={{ background: column.color.bg, color: column.color.fg }}
            >
              {column.entry.name}
            </span>
            <span className="inspector-nav">
              {event && sequence.length > 1 && (
                <>
                  <button
                    className="icon-button small"
                    onClick={() => step(-1)}
                    disabled={index <= 0}
                    title="Previous (K)"
                  >
                    <Icon name="chevron-up" size={14} />
                  </button>
                  <span className="muted">
                    {formatNumber(index + 1)} / {formatNumber(sequence.length)}
                  </span>
                  <button
                    className="icon-button small"
                    onClick={() => step(1)}
                    disabled={index === -1 || index >= sequence.length - 1}
                    title="Next (J)"
                  >
                    <Icon name="chevron-down" size={14} />
                  </button>
                </>
              )}
              <button
                className="icon-button"
                onClick={() => onInspect(null)}
                aria-label="Close"
              >
                <Icon name="x" />
              </button>
            </span>
          </header>

          {event ? (
            <EventDetail
              event={event}
              column={column}
              onBack={
                inspect?.cluster
                  ? () => onInspect({ ...inspect, eventId: undefined })
                  : undefined
              }
            />
          ) : (
            inspect?.cluster && (
              <ClusterList
                label={inspect.cluster.label}
                events={inspect.cluster.ids
                  .map((id) => byId.get(id))
                  .filter((e): e is SourceEvent => Boolean(e))}
                onPick={(id) => onInspect({ ...inspect, eventId: id })}
              />
            )
          )}
        </>
      )}
    </aside>
  )
}

function EventDetail({
  event,
  column,
  onBack,
}: {
  event: SourceEvent
  column: Column
  onBack?: () => void
}) {
  const date = column.state?.status === 'ok' ? column.state.result.date : ''
  return (
    <div className="event-detail">
      {onBack && (
        <button className="link back" onClick={onBack}>
          ← Back to the list
        </button>
      )}
      <h2>{event.title}</h2>
      <p className="event-when">
        {event.allDay ? (
          <>All day · {formatLongDate(date)}</>
        ) : (
          <>
            {formatFull(event.start)}
            {event.end ? <> – {formatTime(event.end)}</> : null}
            <span className="muted"> · {formatRelative(event.start)}</span>
          </>
        )}
      </p>

      {event.image && (
        // Remote images from arbitrary sources: a plain <img> avoids proxying them.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="event-image"
          src={event.image}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      )}

      {event.body && <p className="event-body">{event.body}</p>}

      {event.fields && (
        <dl className="fields">
          {event.fields.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>
                {/^https?:\/\//.test(v) ? (
                  <a href={v} target="_blank" rel="noreferrer">
                    {v}
                  </a>
                ) : (
                  v
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}

      <div className="event-links">
        {event.url && (
          <a
            className="button"
            href={event.url}
            target="_blank"
            rel="noreferrer"
          >
            <Icon name="external" /> Open original
          </a>
        )}
        {event.geo && (
          <a
            className="button"
            href={`https://www.openstreetmap.org/?mlat=${event.geo[0]}&mlon=${event.geo[1]}#map=13/${event.geo[0]}/${event.geo[1]}`}
            target="_blank"
            rel="noreferrer"
          >
            <Icon name="pin" /> Map
          </a>
        )}
      </div>

      <SourceFooter column={column} />
    </div>
  )
}

function ClusterList({
  label,
  events,
  onPick,
}: {
  label: string
  events: SourceEvent[]
  onPick: (id: string) => void
}) {
  const shown = events.slice(0, CLUSTER_CAP)
  return (
    <div className="cluster">
      <h2>
        {formatNumber(events.length)} events{' '}
        <span className="muted">· {label}</span>
      </h2>
      <ul>
        {shown.map((e) => (
          <li key={e.id}>
            <button onClick={() => onPick(e.id)}>
              {!e.allDay && (
                <span className="muted">{formatTime(e.start)}</span>
              )}
              <span>{e.title}</span>
            </button>
          </li>
        ))}
      </ul>
      {events.length > shown.length && (
        <p className="muted">
          …and {formatNumber(events.length - shown.length)} more. Try the filter
          to narrow them down.
        </p>
      )}
    </div>
  )
}

function SourceFooter({ column }: { column: Column }) {
  const s = column.state?.status === 'ok' ? column.state.result : null
  return (
    <footer className="source-footer">
      <p>{column.entry.description}</p>
      {column.entry.notes && <p className="muted">{column.entry.notes}</p>}
      <p className="source-links">
        <a href={column.entry.homepage} target="_blank" rel="noreferrer">
          About this dataset
        </a>
        {s && (
          <a
            href={s.upstream.split(' ')[0]}
            target="_blank"
            rel="noreferrer"
            title={s.upstream}
          >
            Raw response
          </a>
        )}
        {!column.entry.custom && (
          <a
            href={`/api/adapters/${column.id}`}
            target="_blank"
            rel="noreferrer"
          >
            <Icon name="code" size={12} /> Adapter definition
          </a>
        )}
      </p>
      {s && (
        <p className="muted small">
          Fetched {s.via === 'jqp' ? 'through jqp' : 'directly'} in{' '}
          {formatNumber(s.ms)} ms · {formatRelative(Date.parse(s.fetchedAt))}
        </p>
      )}
    </footer>
  )
}
