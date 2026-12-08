import type { Adapter } from '@/lib/adapter/types'
import { cities, citySafety } from './cities'
import { culture, economy, sports } from './culture-economy-sports'
import { earthSpace } from './earth-space'
import { government, health } from './government'

/** Every built-in adapter, in display order within each category. */
export const adapters: Adapter[] = [
  ...earthSpace,
  ...government,
  ...health,
  ...citySafety,
  ...cities,
  ...culture,
  ...economy,
  ...sports,
]

export const adapterById: Record<string, Adapter> = Object.fromEntries(
  adapters.map((a) => [a.id, a]),
)

export { DEFAULT_SOURCES } from './defaults'
