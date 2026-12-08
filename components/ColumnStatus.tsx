'use client'

import { formatNumber } from '@/lib/client/format'
import { Icon } from './Icon'
import type { Column } from './types'

/** One-line summary of a source's state: loading, error, or counts. */
export function ColumnStatus({
  column,
  onRetry,
}: {
  column: Column
  onRetry: () => void
}) {
  const s = column.state
  if (!s || s.status === 'loading') {
    return (
      <div className="col-status">
        <span className="spinner" aria-hidden /> Loading…
      </div>
    )
  }
  if (s.status === 'error') {
    return (
      <div
        className="col-status error"
        title={
          s.error.upstream
            ? `${s.error.error}\n${s.error.upstream}`
            : s.error.error
        }
      >
        <Icon name="alert" size={12} />{' '}
        <span className="col-status-text">{s.error.error}</span>
        <button className="link" onClick={onRetry}>
          Retry
        </button>
      </div>
    )
  }
  const { total, truncated, events } = s.result
  const shown = column.events.length
  const filtered = shown !== events.length
  return (
    <div className="col-status" title={column.entry.notes}>
      {total === 0 ? (
        <span className="muted">
          No events{column.entry.notes ? ' · ' + column.entry.notes : ''}
        </span>
      ) : (
        <>
          <strong>{formatNumber(shown)}</strong>
          {filtered && (
            <span className="muted"> of {formatNumber(events.length)}</span>
          )}{' '}
          {shown === 1 ? 'event' : 'events'}
          {truncated && (
            <span className="muted">
              {' '}
              · first {formatNumber(events.length)} of {formatNumber(total)}
            </span>
          )}
          {column.entry.notes && (
            <span className="note-icon" aria-label={column.entry.notes}>
              <Icon name="info" size={12} />
            </span>
          )}
        </>
      )}
    </div>
  )
}
