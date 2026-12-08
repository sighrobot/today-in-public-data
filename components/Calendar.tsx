'use client'

import { useEffect, useMemo, useState } from 'react'
import { pad, today } from '@/lib/adapter/dates'
import { Icon } from './Icon'

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const monthName = new Intl.DateTimeFormat(undefined, {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

/** A small month grid. Dates are YYYY-MM-DD strings throughout. */
export function Calendar({
  date,
  onSelect,
}: {
  date: string
  onSelect: (d: string) => void
}) {
  const [y, m] = date.split('-').map(Number)
  const [view, setView] = useState({ y, m })
  useEffect(() => setView({ y, m }), [y, m])

  const now = today()
  const cells = useMemo(() => {
    const first = new Date(Date.UTC(view.y, view.m - 1, 1))
    const days = new Date(Date.UTC(view.y, view.m, 0)).getUTCDate()
    const out: Array<string | null> = Array(first.getUTCDay()).fill(null)
    for (let d = 1; d <= days; d++)
      out.push(`${view.y}-${pad(view.m)}-${pad(d)}`)
    return out
  }, [view])

  const shift = (n: number) =>
    setView(({ y, m }) => {
      const d = new Date(Date.UTC(y, m - 1 + n, 1))
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1 }
    })

  return (
    <div className="calendar">
      <div className="calendar-head">
        <button
          className="icon-button small"
          onClick={() => shift(-1)}
          aria-label="Previous month"
        >
          <Icon name="chevron-left" size={14} />
        </button>
        <span>{monthName.format(Date.UTC(view.y, view.m - 1, 1))}</span>
        <button
          className="icon-button small"
          onClick={() => shift(1)}
          aria-label="Next month"
        >
          <Icon name="chevron-right" size={14} />
        </button>
      </div>
      <div className="calendar-grid" role="grid">
        {WEEKDAYS.map((d, i) => (
          <span key={i} className="weekday" aria-hidden>
            {d}
          </span>
        ))}
        {cells.map((c, i) =>
          c ? (
            <button
              key={c}
              className={`day ${c === date ? 'selected' : ''} ${c === now ? 'today' : ''}`}
              onClick={() => onSelect(c)}
              aria-current={c === date ? 'date' : undefined}
              aria-label={c}
            >
              {Number(c.slice(8))}
            </button>
          ) : (
            <span key={`e${i}`} />
          ),
        )}
      </div>
    </div>
  )
}
