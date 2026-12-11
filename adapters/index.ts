import type { Adapter } from '@/lib/adapter/types'
import { cities, citySafety } from './cities'
import { culture, economy, sports } from './culture-economy-sports'
import { earthSpace } from './earth-space'
import { government, health } from './government'
import {
  moreCulture,
  moreEarthSpace,
  moreEconomy,
  moreGovernment,
  moreHealth,
  moreScience,
} from './more'
import { moreCities, moreCitySafety } from './more-cities'
import { evenMoreCities, evenMoreCitySafety } from './even-more-cities'
import { meetings } from './meetings'

/** Every built-in adapter, in display order within each category. */
export const adapters: Adapter[] = [
  ...earthSpace,
  ...moreEarthSpace,
  ...moreScience,
  ...government,
  ...moreGovernment,
  ...meetings,
  ...health,
  ...moreHealth,
  ...citySafety,
  ...moreCitySafety,
  ...evenMoreCitySafety,
  ...cities,
  ...moreCities,
  ...evenMoreCities,
  ...culture,
  ...moreCulture,
  ...economy,
  ...moreEconomy,
  ...sports,
]

export const adapterById: Record<string, Adapter> = Object.fromEntries(
  adapters.map((a) => [a.id, a]),
)

export { DEFAULT_SOURCES } from './defaults'
