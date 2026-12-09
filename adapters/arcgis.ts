import type { Adapter, Category, MapSpec } from '@/lib/adapter/types'

/**
 * ArcGIS REST feature/map service layers power many city open data portals
 * that are not on Socrata. Like `socrata()`, this only *builds* a plain,
 * serializable adapter.
 *
 * Date columns are stored in UTC, so the query asks for a window from 04:00
 * UTC on the day to 11:00 UTC the next day: that covers a whole local day in
 * every mainland North American time zone, and the engine's day window trims
 * the rest.
 */
export interface ArcgisOptions {
  id: string
  name: string
  description: string
  category?: Category
  region: string
  timezone: string
  homepage: string
  /** The layer URL, ending in `/FeatureServer/N` or `/MapServer/N`. */
  layer: string
  /** Date column used to select the day. */
  dateField: string
  /** Extra SQL condition, ANDed with the day range. */
  where?: string
  outFields?: string
  /** Items are `features`; templates read `attributes.FIELD`. */
  map: Omit<MapSpec, 'items'>
  notes?: string
}

export function arcgis(o: ArcgisOptions): Adapter {
  const range = `${o.dateField} >= TIMESTAMP '{date} 04:00:00' AND ${o.dateField} < TIMESTAMP '{date+1} 11:00:00'`
  return {
    id: o.id,
    name: o.name,
    description: o.description,
    homepage: o.homepage,
    category: o.category ?? 'Health & Safety',
    region: o.region,
    timezone: o.timezone,
    request: {
      url: `${o.layer}/query`,
      params: {
        where: o.where ? `${range} AND (${o.where})` : range,
        outFields: o.outFields ?? '*',
        orderByFields: `${o.dateField} ASC`,
        returnGeometry: 'false',
        resultRecordCount: 2000,
        f: 'json',
      },
    },
    map: { items: 'features', ...o.map },
    ...(o.notes ? { notes: o.notes } : {}),
  }
}
