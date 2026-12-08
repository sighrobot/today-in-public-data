import { adapters } from '@/adapters'
import { ClientRoot } from '@/components/ClientRoot'
import { toCatalogEntry } from '@/lib/client/catalog'

// Static: the page ships the source catalog only. Events are fetched per
// source from /api/events, which the CDN caches.
export const dynamic = 'force-static'

export default function Page() {
  return <ClientRoot catalog={adapters.map((a) => toCatalogEntry(a))} />
}
