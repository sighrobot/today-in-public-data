import type { Adapter, Category, MapSpec } from '@/lib/adapter/types'

/**
 * Socrata (SODA) portals power most US city open data. This helper only
 * *builds* a plain adapter object; the result is as serializable as any
 * hand-written adapter.
 */
export interface SocrataOptions {
  id: string
  name: string
  description: string
  category: Category
  region: string
  timezone: string
  /** e.g. `data.cityofnewyork.us` */
  domain: string
  /** Four-by-four dataset id, e.g. `erm2-nwe9`. */
  dataset: string
  /** Floating timestamp column used to select the day. */
  dateField: string
  /** The date column is text like `2026-12-06 00:00:00` rather than a timestamp. */
  dateIsText?: boolean
  /** Extra SoQL condition, ANDed with the day range. */
  where?: string
  select?: string
  group?: string
  /** Defaults to the date column; set it when `group` leaves that out. */
  order?: string
  limit?: number
  map: MapSpec
  notes?: string
  homepage?: string
}

export function socrata(o: SocrataOptions): Adapter {
  const range = o.dateIsText
    ? `${o.dateField} >= '{date}' AND ${o.dateField} < '{date+1}'`
    : `${o.dateField} >= '{date}T00:00:00' AND ${o.dateField} < '{date+1}T00:00:00'`
  const params: Record<string, string | number> = {
    $where: o.where ? `${range} AND (${o.where})` : range,
    $order: o.order ?? `${o.dateField} ASC`,
    $limit: o.limit ?? 10000,
  }
  if (o.select) params.$select = o.select
  if (o.group) params.$group = o.group
  return {
    id: o.id,
    name: o.name,
    description: o.description,
    homepage: o.homepage ?? `https://${o.domain}/d/${o.dataset}`,
    category: o.category,
    region: o.region,
    timezone: o.timezone,
    request: { url: `https://${o.domain}/resource/${o.dataset}.json`, params },
    map: o.map,
    ...(o.notes ? { notes: o.notes } : {}),
  }
}
