import type { SourceEvent } from '@/lib/adapter/types'
import type { CatalogEntry } from '@/lib/client/catalog'
import type { Swatch } from '@/lib/client/colors'
import type { Entry } from '@/lib/client/store'

export type View = 'timeline' | 'list'

export interface Column {
  id: string
  entry: CatalogEntry
  color: Swatch
  state?: Entry
  /** Events after the text filter. */
  events: SourceEvent[]
}
