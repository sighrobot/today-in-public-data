import type { Adapter, Category } from '@/lib/adapter/types'

/** What the UI needs to know about an adapter (no request or mapping). */
export interface CatalogEntry {
  id: string
  name: string
  description: string
  homepage: string
  category: Category | 'Custom'
  region: string
  notes?: string
  key?: Adapter['key']
  usesJq: boolean
  custom?: boolean
}

export function toCatalogEntry(a: Adapter, custom = false): CatalogEntry {
  return {
    id: a.id,
    name: a.name,
    description: a.description,
    homepage: a.homepage,
    category: custom ? 'Custom' : a.category,
    region: a.region,
    ...(a.notes ? { notes: a.notes } : {}),
    ...(a.key ? { key: a.key } : {}),
    usesJq: Boolean(a.jq),
    ...(custom ? { custom: true } : {}),
  }
}
