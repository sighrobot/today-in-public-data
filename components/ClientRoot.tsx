'use client'

import dynamic from 'next/dynamic'
import type { CatalogEntry } from '@/lib/client/catalog'

// The app reads the URL, localStorage and the viewer's timezone on first
// render, so it renders only in the browser; the shell below paints first.
const App = dynamic(() => import('./App'), {
  ssr: false,
  loading: () => (
    <div className="app">
      <header className="header">
        <h1 className="masthead">
          <span>Today in Public Data</span>
        </h1>
      </header>
      <div className="app-body boot">
        <span className="spinner" aria-label="Loading" />
      </div>
    </div>
  ),
})

export function ClientRoot({ catalog }: { catalog: CatalogEntry[] }) {
  return <App catalog={catalog} />
}
