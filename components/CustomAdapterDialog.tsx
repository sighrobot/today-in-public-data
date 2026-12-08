'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { runAdapter } from '@/lib/adapter/run'
import type { Adapter, SourceResult } from '@/lib/adapter/types'
import { validateAdapter } from '@/lib/adapter/validate'
import type { CatalogEntry } from '@/lib/client/catalog'
import { formatNumber, formatTime } from '@/lib/client/format'

const EXAMPLE: Adapter = {
  id: 'my-earthquakes',
  name: 'Big Earthquakes',
  description: 'Magnitude 4.5+ earthquakes worldwide, from the USGS.',
  homepage: 'https://earthquake.usgs.gov/fdsnws/event/1/',
  category: 'Earth & Space',
  region: 'Global',
  request: {
    url: 'https://earthquake.usgs.gov/fdsnws/event/1/query',
    params: {
      format: 'geojson',
      starttime: '{date}',
      endtime: '{date+1}',
      minmagnitude: 4.5,
    },
  },
  map: {
    items: 'features',
    id: '{{id}}',
    title: '{{properties.title}}',
    time: '{{properties.time}}',
    url: '{{properties.url}}',
    fields: { Depth: '{{geometry.coordinates.2|fixed:1}} km' },
  },
}

interface Props {
  date: string
  initial?: Adapter
  builtIns: CatalogEntry[]
  onSave: (a: Adapter, replacing?: string) => void
  onClose: () => void
}

export function CustomAdapterDialog({
  date,
  initial,
  builtIns,
  onSave,
  onClose,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [text, setText] = useState(() =>
    JSON.stringify(initial ?? EXAMPLE, null, 2),
  )
  const [preview, setPreview] = useState<{
    result?: SourceResult
    error?: string
    loading?: boolean
  }>({})

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  const { adapter, errors } = useMemo(() => {
    let parsed: unknown
    try {
      parsed = JSON.parse(text)
    } catch (e) {
      return {
        adapter: null,
        errors: [`Not valid JSON: ${(e as Error).message}`],
      }
    }
    const errors = validateAdapter(parsed)
    const id = (parsed as Adapter)?.id
    if (id !== initial?.id && builtIns.some((b) => b.id === id)) {
      errors.push(`"${id}" is already a built-in adapter: pick another id`)
    }
    return { adapter: errors.length ? null : (parsed as Adapter), errors }
  }, [text, builtIns, initial?.id])

  const loadBuiltIn = async (id: string) => {
    if (!id) return setText(JSON.stringify(EXAMPLE, null, 2))
    const res = await fetch(`/api/adapters/${id}`)
    const a = (await res.json()) as Adapter
    setText(
      JSON.stringify(
        { ...a, id: `my-${a.id}`, name: `${a.name} (copy)` },
        null,
        2,
      ),
    )
    setPreview({})
  }

  const runPreview = async () => {
    if (!adapter) return
    setPreview({ loading: true })
    try {
      setPreview({
        result: await runAdapter(adapter, { date, alwaysViaJqp: true }),
      })
    } catch (e) {
      setPreview({ error: (e as Error).message })
    }
  }

  return (
    <dialog ref={ref} className="dialog" onClose={onClose} onCancel={onClose}>
      <form
        method="dialog"
        className="dialog-body"
        onSubmit={(e) => e.preventDefault()}
      >
        <header className="dialog-head">
          <h2>{initial ? 'Edit source' : 'Add your own source'}</h2>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </header>

        <p className="muted">
          An adapter is plain JSON: a request with date variables like{' '}
          <code>{'{date}'}</code> and <code>{'{date+1:YYYYMMDD}'}</code>, and a{' '}
          <code>map</code> of item templates like{' '}
          <code>{'{{properties.title}}'}</code>. Add a <code>jq</code> filter to
          reshape the response first; custom sources always run in your browser
          through{' '}
          <a
            href="https://github.com/sighrobot/jqp"
            target="_blank"
            rel="noreferrer"
          >
            jqp
          </a>
          . They are saved in this browser only.
        </p>

        {!initial && (
          <label className="field">
            <span>Start from</span>
            <select
              onChange={(e) => loadBuiltIn(e.target.value)}
              defaultValue=""
            >
              <option value="">Example: big earthquakes</option>
              {builtIns.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
        )}

        <textarea
          className="code"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setPreview({})
          }}
          spellCheck={false}
          aria-label="Adapter JSON"
        />

        {errors.length > 0 ? (
          <ul className="errors">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        ) : (
          <p className="ok">Looks valid.</p>
        )}

        {preview.loading && (
          <p className="muted">Fetching {date} through jqp…</p>
        )}
        {preview.error && <p className="errors">{preview.error}</p>}
        {preview.result && (
          <div className="preview">
            <p>
              <strong>{formatNumber(preview.result.total)}</strong> events on{' '}
              {date}
            </p>
            <ul>
              {[...preview.result.events]
                .sort((a, b) => a.start - b.start)
                .slice(0, 6)
                .map((e) => (
                  <li key={e.id}>
                    <span className="muted">
                      {e.allDay ? 'all day' : formatTime(e.start)}
                    </span>{' '}
                    {e.title}
                  </li>
                ))}
            </ul>
          </div>
        )}

        <footer className="dialog-foot">
          <button
            type="button"
            className="button"
            onClick={runPreview}
            disabled={!adapter || preview.loading}
          >
            Preview {date}
          </button>
          <button
            type="button"
            className="button primary"
            disabled={!adapter}
            onClick={() => adapter && onSave(adapter, initial?.id)}
          >
            Save source
          </button>
        </footer>
      </form>
    </dialog>
  )
}
