import type { Adapter } from '@/lib/adapter/types'
import { socrata } from './socrata'

const DATA_GOV_KEY = {
  env: 'DATA_GOV_API_KEY',
  signup: 'https://api.data.gov/signup/',
}

/** City, latitude, longitude. */
const WEATHER_CITIES: Array<[string, number, number]> = [
  ['New York', 40.71, -74.01],
  ['Los Angeles', 34.05, -118.24],
  ['Chicago', 41.88, -87.63],
  ['Mexico City', 19.43, -99.13],
  ['São Paulo', -23.55, -46.63],
  ['Buenos Aires', -34.6, -58.38],
  ['London', 51.51, -0.13],
  ['Paris', 48.86, 2.35],
  ['Berlin', 52.52, 13.4],
  ['Moscow', 55.76, 37.62],
  ['Istanbul', 41.01, 28.98],
  ['Cairo', 30.04, 31.24],
  ['Lagos', 6.52, 3.38],
  ['Nairobi', -1.29, 36.82],
  ['Dubai', 25.2, 55.27],
  ['Delhi', 28.61, 77.21],
  ['Beijing', 39.9, 116.4],
  ['Tokyo', 35.68, 139.69],
  ['Jakarta', -6.21, 106.85],
  ['Sydney', -33.87, 151.21],
]

/** WMO weather interpretation codes, as a `lookup` table. */
const WMO_CODES =
  '0=Clear,1=Mostly clear,2=Partly cloudy,3=Overcast,45=Fog,48=Freezing fog,' +
  '51=Light drizzle,53=Drizzle,55=Heavy drizzle,56=Freezing drizzle,57=Freezing drizzle,' +
  '61=Light rain,63=Rain,65=Heavy rain,66=Freezing rain,67=Freezing rain,' +
  '71=Light snow,73=Snow,75=Heavy snow,77=Snow grains,80=Showers,81=Showers,82=Heavy showers,' +
  '85=Snow showers,86=Heavy snow showers,95=Thunderstorms,96=Thunderstorms with hail,99=Thunderstorms with hail'

/** Multi-state lottery results published by New York on data.ny.gov. */
const lottery = (
  id: string,
  name: string,
  description: string,
  dataset: string,
  fields: Record<string, string>,
): Adapter =>
  socrata({
    id,
    name,
    description,
    category: 'Culture & Media',
    region: 'United States',
    timezone: 'America/New_York',
    domain: 'data.ny.gov',
    dataset,
    dateField: 'draw_date',
    map: {
      id: '{{draw_date|slice:0:10}}',
      title: `${name}: {{winning_numbers}}`,
      fields,
    },
  })

/** EDGAR full-text search: [id, name, forms, description]. */
const SEC_FORMS: Array<[string, string, string, string]> = [
  [
    'sec-ipo-filings',
    'SEC IPO Registrations',
    'S-1,F-1,S-1/A,F-1/A',
    'Registration statements for initial public offerings (S-1 and F-1, with amendments).',
  ],
  [
    'sec-annual-reports',
    'SEC Annual Reports',
    '10-K,20-F,40-F',
    'Annual reports filed by public companies (10-K, 20-F, 40-F).',
  ],
  [
    'sec-activist-stakes',
    'SEC Activist Stakes',
    'SCHEDULE 13D,SCHEDULE 13D/A,SC 13D,SC 13D/A',
    'Schedule 13D filings: investors taking 5%+ stakes with plans to influence a company.',
  ],
  [
    'sec-quarterly-reports',
    'SEC Quarterly Reports',
    '10-Q',
    'Quarterly reports filed by public companies (10-Q).',
  ],
  [
    'sec-private-placements',
    'SEC Private Placements',
    'D',
    'Form D notices of exempt offerings: startups and funds raising money privately.',
  ],
  [
    'sec-proxy-statements',
    'SEC Proxy Statements',
    'DEF 14A,DEFM14A',
    'Definitive proxy statements ahead of shareholder meetings and merger votes.',
  ],
  [
    'sec-merger-registrations',
    'SEC Merger Registrations',
    'S-4,F-4,S-4/A,F-4/A',
    'Registration statements for shares issued in mergers and exchange offers (S-4, F-4).',
  ],
  [
    'sec-delistings',
    'SEC Delistings',
    '25-NSE,25',
    'Notices that a security is being removed from an exchange (Form 25).',
  ],
  [
    'sec-passive-stakes',
    'SEC Passive Stakes',
    'SCHEDULE 13G,SCHEDULE 13G/A,SC 13G,SC 13G/A',
    'Schedule 13G filings: passive investors holding 5%+ of a company.',
  ],
  [
    'sec-shelf-registrations',
    'SEC Shelf Registrations',
    'S-3,F-3,S-3ASR,F-3ASR',
    'Shelf registrations that let companies sell securities over time (S-3, F-3).',
  ],
  [
    'sec-foreign-issuer-reports',
    'SEC Foreign Issuer Reports',
    '6-K',
    'Current reports from foreign companies listed in the US (6-K).',
  ],
  [
    'sec-final-prospectuses',
    'SEC Final Prospectuses',
    '424B4',
    'Final prospectuses, filed when an offering such as an IPO prices (424B4).',
  ],
  [
    'sec-exchange-listings',
    'SEC Exchange Listings',
    '8-A12B',
    'Registrations of securities for listing on a national exchange (8-A12B).',
  ],
  [
    'sec-late-filings',
    'SEC Late Filing Notices',
    'NT 10-K,NT 10-Q,NT 20-F',
    'Notices that a company will file its annual or quarterly report late.',
  ],
  [
    'sec-deregistrations',
    'SEC Deregistrations',
    '15-12B,15-12G,15-15D',
    'Companies ending their SEC registration and reporting (Form 15).',
  ],
  [
    'sec-tender-offers',
    'SEC Tender Offers',
    'SC TO-T,SC TO-I,SC 14D9',
    'Tender offers for a company’s shares, and the target’s response.',
  ],
  [
    'sec-going-private',
    'SEC Going-Private Deals',
    'SC 13E3',
    'Going-private transactions by affiliates of a public company (13E-3).',
  ],
  [
    'sec-reg-a-offerings',
    'SEC Regulation A Offerings',
    '1-A,1-A/A',
    'Regulation A offerings: smaller public offerings open to everyone.',
  ],
  [
    'sec-crowdfunding',
    'SEC Crowdfunding Offerings',
    'C',
    'Regulation Crowdfunding offerings by startups and small businesses (Form C).',
  ],
]

/** Stack Exchange sites with their own adapter: [site, name, homepage host]. */
const STACK_EXCHANGE_SITES: Array<[string, string, string]> = [
  ['superuser', 'Super User', 'superuser.com'],
  ['serverfault', 'Server Fault', 'serverfault.com'],
  ['askubuntu', 'Ask Ubuntu', 'askubuntu.com'],
  ['math', 'Mathematics Stack Exchange', 'math.stackexchange.com'],
  ['mathoverflow.net', 'MathOverflow', 'mathoverflow.net'],
  ['physics', 'Physics Stack Exchange', 'physics.stackexchange.com'],
  ['stats', 'Cross Validated', 'stats.stackexchange.com'],
  ['unix', 'Unix & Linux Stack Exchange', 'unix.stackexchange.com'],
  ['tex', 'TeX Stack Exchange', 'tex.stackexchange.com'],
  ['english', 'English Language & Usage', 'english.stackexchange.com'],
  ['academia', 'Academia Stack Exchange', 'academia.stackexchange.com'],
  ['travel', 'Travel Stack Exchange', 'travel.stackexchange.com'],
  ['cooking', 'Seasoned Advice', 'cooking.stackexchange.com'],
  ['diy', 'Home Improvement Stack Exchange', 'diy.stackexchange.com'],
  [
    'worldbuilding',
    'Worldbuilding Stack Exchange',
    'worldbuilding.stackexchange.com',
  ],
  [
    'scifi',
    'Science Fiction & Fantasy Stack Exchange',
    'scifi.stackexchange.com',
  ],
]

/** Kraken pairs with their own price adapter: [pair, symbol, name]. */
const CRYPTO_PAIRS: Array<[string, string, string]> = [
  ['ETHUSD', 'ETH', 'Ether'],
  ['SOLUSD', 'SOL', 'Solana'],
  ['XRPUSD', 'XRP', 'XRP'],
  ['XDGUSD', 'DOGE', 'Dogecoin'],
  ['ADAUSD', 'ADA', 'Cardano'],
  ['LTCUSD', 'LTC', 'Litecoin'],
]

/** NASA DONKI space weather event types: [type, id, name, description, title]. */
const DONKI_FEEDS: Array<[string, string, string, string, string]> = [
  [
    'CME',
    'coronal-mass-ejections',
    'Coronal Mass Ejections',
    'Coronal mass ejections spotted by NASA’s space weather analysts (DONKI).',
    'Coronal mass ejection{{sourceLocation|prefix:" at "}}',
  ],
  [
    'GST',
    'geomagnetic-storms',
    'Geomagnetic Storms',
    'Geomagnetic storms recorded by NASA’s space weather analysts (DONKI).',
    'Geomagnetic storm, Kp {{allKpIndex|pluck:kpIndex|join}}',
  ],
  [
    'IPS',
    'interplanetary-shocks',
    'Interplanetary Shocks',
    'Interplanetary shocks detected near Earth, Mars and spacecraft (DONKI).',
    'Interplanetary shock at {{location}}',
  ],
  [
    'SEP',
    'solar-energetic-particles',
    'Solar Energetic Particle Events',
    'Solar energetic particle events recorded by NASA (DONKI).',
    'Solar energetic particle event',
  ],
  [
    'HSS',
    'high-speed-streams',
    'Solar Wind High-Speed Streams',
    'High-speed solar wind streams reaching Earth (DONKI).',
    'High-speed solar wind stream',
  ],
  [
    'RBE',
    'radiation-belt-enhancements',
    'Radiation Belt Enhancements',
    'Enhancements of Earth’s outer radiation belt (DONKI).',
    'Radiation belt enhancement',
  ],
]

export const moreEarthSpace: Adapter[] = [
  {
    id: 'nws-alerts',
    name: 'National Weather Service Alerts',
    description:
      'Warnings, watches and advisories issued by the US National Weather Service.',
    homepage: 'https://www.weather.gov/documentation/services-web-api',
    category: 'Earth & Space',
    region: 'United States',
    timezone: 'America/New_York',
    request: {
      url: 'https://api.weather.gov/alerts',
      params: {
        start: '{date:iso}',
        end: '{date+1:iso}',
        status: 'actual',
        message_type: 'alert',
        limit: 500,
      },
    },
    notes: 'Covers roughly the past month. Busy days can exceed 500 alerts.',
    map: {
      items: 'features',
      id: '{{properties.id}}',
      title: '{{properties.event}}: {{properties.areaDesc|truncate:90}}',
      time: '{{properties.sent}}',
      end: '{{properties.ends ?? properties.expires}}',
      url: 'https://alerts.weather.gov/search?id={{properties.id|encode}}',
      body: '{{properties.headline}}\n\n{{properties.description}}',
      fields: {
        Severity: '{{properties.severity}}',
        Urgency: '{{properties.urgency}}',
        Certainty: '{{properties.certainty}}',
        Areas: '{{properties.areaDesc}}',
        Office: '{{properties.senderName}}',
      },
    },
  },
  {
    id: 'historic-earthquakes',
    name: 'Historic Earthquakes on This Day',
    description:
      'Significant earthquakes on this calendar day since 2150 BC, from NOAA’s NCEI hazards database.',
    homepage: 'https://www.ngdc.noaa.gov/hazel/view/hazards/earthquake/search',
    category: 'Earth & Space',
    region: 'Global',
    request: {
      url: 'https://www.ngdc.noaa.gov/hazel/hazard-service/api/v1/earthquakes',
      params: { month: '{date:M}', day: '{date:D}' },
    },
    window: 'none',
    map: {
      items: 'items',
      id: '{{id}}',
      title:
        '{{year}}: {{eqMagnitude|prefix:M|suffix:" "}}{{locationName|replace:"  ":" "|title}}',
      url: 'https://www.ngdc.noaa.gov/hazel/view/hazards/earthquake/event-more-info/{{id}}',
      fields: {
        Year: '{{year}}',
        Magnitude: '{{eqMagnitude}}',
        Intensity: '{{intensity}}',
        Deaths: '{{deathsTotal|number}}',
        Country: '{{country|title}}',
      },
      lat: '{{latitude}}',
      lon: '{{longitude}}',
    },
  },
  {
    id: 'historic-tsunamis',
    name: 'Historic Tsunamis on This Day',
    description:
      'Tsunamis on this calendar day through history, from NOAA’s NCEI hazards database.',
    homepage:
      'https://www.ngdc.noaa.gov/hazel/view/hazards/tsunami/event-search',
    category: 'Earth & Space',
    region: 'Global',
    request: {
      url: 'https://www.ngdc.noaa.gov/hazel/hazard-service/api/v1/tsunamis/events',
      params: { month: '{date:M}', day: '{date:D}' },
    },
    window: 'none',
    map: {
      items: 'items',
      id: '{{id}}',
      title: '{{year}}: {{locationName|title}}',
      url: 'https://www.ngdc.noaa.gov/hazel/view/hazards/tsunami/event-more-info/{{id}}',
      fields: {
        Year: '{{year}}',
        'Max water height': '{{maxWaterHeight|suffix:" m"}}',
        'Quake magnitude': '{{eqMagnitude}}',
        Deaths: '{{deathsTotal|number}}',
        Country: '{{country|title}}',
      },
      lat: '{{latitude}}',
      lon: '{{longitude}}',
    },
  },
  {
    id: 'spaceflight-news',
    name: 'Spaceflight News',
    description:
      'Spaceflight and astronomy articles from dozens of news sites, via the Spaceflight News API.',
    homepage: 'https://spaceflightnewsapi.net/',
    category: 'Earth & Space',
    region: 'Global',
    request: {
      url: 'https://api.spaceflightnewsapi.net/v4/articles/',
      params: {
        published_at_gte: '{date:iso}',
        published_at_lt: '{date+1:iso}',
        limit: 200,
        ordering: 'published_at',
      },
    },
    map: {
      items: 'results',
      id: '{{id}}',
      title: '{{title}}',
      time: '{{published_at}}',
      url: '{{url}}',
      image: '{{image_url}}',
      body: '{{summary}}',
      fields: { Site: '{{news_site}}' },
    },
  },
  {
    id: 'nasa-epic',
    name: 'Earth from DSCOVR (EPIC)',
    description:
      'Full-disc pictures of the sunlit Earth from NASA’s EPIC camera, a million miles away.',
    homepage: 'https://epic.gsfc.nasa.gov/',
    category: 'Earth & Space',
    region: 'Global',
    request: { url: 'https://epic.gsfc.nasa.gov/api/natural/date/{date}' },
    notes: 'Pictures appear a day or two later.',
    map: {
      id: '{{identifier}}',
      title:
        'Earth centred on {{centroid_coordinates.lat|fixed:1}}°, {{centroid_coordinates.lon|fixed:1}}°',
      time: '{{date}}',
      url: 'https://epic.gsfc.nasa.gov/archive/natural/{{date|slice:0:4}}/{{date|slice:5:7}}/{{date|slice:8:10}}/png/{{image}}.png',
      image:
        'https://epic.gsfc.nasa.gov/archive/natural/{{date|slice:0:4}}/{{date|slice:5:7}}/{{date|slice:8:10}}/thumbs/{{image}}.jpg',
      body: '{{caption}}',
      lat: '{{centroid_coordinates.lat}}',
      lon: '{{centroid_coordinates.lon}}',
    },
  },
  {
    id: 'wildfires',
    name: 'US Wildfires',
    description:
      'Wildfires and prescribed burns reported to the national interagency fire system (WFIGS).',
    homepage:
      'https://data-nifc.opendata.arcgis.com/datasets/nifc::wfigs-incident-locations-current',
    category: 'Earth & Space',
    region: 'United States',
    timezone: 'America/Denver',
    request: {
      url: 'https://services3.arcgis.com/T4QMspbfLg3qTGWY/arcgis/rest/services/WFIGS_Incident_Locations_Current/FeatureServer/0/query',
      params: {
        // A wider UTC range; the day is cut in Mountain time afterwards.
        where:
          "FireDiscoveryDateTime >= DATE '{date-1}' AND FireDiscoveryDateTime < DATE '{date+2}'",
        outFields:
          'IrwinID,IncidentName,IncidentTypeCategory,FireDiscoveryDateTime,IncidentSize,FireCause,POOCounty,POOState,POOProtectingAgency,PercentContained,InitialLatitude,InitialLongitude',
        f: 'json',
        resultRecordCount: 2000,
      },
    },
    notes: 'Covers the current fire year.',
    map: {
      items: 'features',
      id: '{{attributes.IrwinID}}',
      title:
        '{{attributes.IncidentName|title}} {{attributes.IncidentTypeCategory|lookup:WF=Fire,RX=Prescribed burn,CX=Complex}}',
      time: '{{attributes.FireDiscoveryDateTime}}',
      fields: {
        Size: '{{attributes.IncidentSize|number|suffix:" acres"}}',
        Contained: '{{attributes.PercentContained|suffix:%}}',
        Cause: '{{attributes.FireCause}}',
        County: '{{attributes.POOCounty}}',
        State: '{{attributes.POOState|after:US-}}',
        Agency: '{{attributes.POOProtectingAgency}}',
      },
      lat: '{{attributes.InitialLatitude}}',
      lon: '{{attributes.InitialLongitude}}',
    },
  },
  {
    id: 'gbif-observations',
    name: 'Biodiversity Observations (GBIF)',
    description:
      'Photographed occurrences of species worldwide, pooled by GBIF from eBird, iNaturalist, museums and surveys.',
    homepage: 'https://www.gbif.org/occurrence/search',
    category: 'Earth & Space',
    region: 'Global',
    request: {
      url: 'https://api.gbif.org/v1/occurrence/search',
      params: { eventDate: '{date}', mediaType: 'StillImage', limit: 300 },
    },
    notes:
      'The first 300 records with a photo. Records keep arriving for weeks.',
    map: {
      items: 'results',
      id: '{{key}}',
      title: '{{vernacularName ?? species ?? scientificName}}',
      time: '{{eventDate}}',
      url: 'https://www.gbif.org/occurrence/{{key}}',
      image: '{{media.0.identifier}}',
      fields: {
        Species: '{{scientificName}}',
        Kingdom: '{{kingdom}}',
        Country: '{{country}}',
        Locality: '{{locality ?? stateProvince}}',
        By: '{{recordedBy}}',
        Dataset: '{{datasetName}}',
      },
      lat: '{{decimalLatitude}}',
      lon: '{{decimalLongitude}}',
    },
  },
  {
    id: 'world-weather',
    name: 'Weather in World Cities',
    description:
      'Daily high, low, precipitation and conditions in 20 major cities, from Open-Meteo.',
    homepage: 'https://open-meteo.com/',
    category: 'Earth & Space',
    region: 'Global',
    request: {
      url: 'https://api.open-meteo.com/v1/forecast',
      params: {
        latitude: WEATHER_CITIES.map((c) => c[1]).join(','),
        longitude: WEATHER_CITIES.map((c) => c[2]).join(','),
        daily:
          'temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code,wind_speed_10m_max',
        start_date: '{date}',
        end_date: '{date}',
        timezone: 'auto',
      },
    },
    jq: `${JSON.stringify(WEATHER_CITIES.map((c) => c[0]))} as $names
      | [to_entries[] | .key as $i | .value | {city: $names[$i], lat: .latitude, lon: .longitude,
          hi: .daily.temperature_2m_max[0], lo: .daily.temperature_2m_min[0],
          rain: .daily.precipitation_sum[0], code: .daily.weather_code[0],
          wind: .daily.wind_speed_10m_max[0]} | select(.hi != null)]`,
    window: 'none',
    notes: 'Forecasts for future days; model analysis for past ones.',
    map: {
      id: '{{city}}',
      title: `{{city}}: {{hi|round}}° / {{lo|round}}°C, {{code|lookup:${WMO_CODES}}}`,
      fields: {
        High: '{{hi}} °C',
        Low: '{{lo}} °C',
        Precipitation: '{{rain}} mm',
        'Max wind': '{{wind}} km/h',
      },
      lat: '{{lat}}',
      lon: '{{lon}}',
    },
  },
  {
    id: 'nyc-weather',
    name: 'Hourly Weather (NYC)',
    description:
      'Hour-by-hour temperature, precipitation and conditions in New York City, from Open-Meteo.',
    homepage: 'https://open-meteo.com/',
    category: 'Earth & Space',
    region: 'New York City',
    timezone: 'America/New_York',
    request: {
      url: 'https://api.open-meteo.com/v1/forecast',
      params: {
        latitude: 40.7128,
        longitude: -74.006,
        hourly:
          'temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m',
        temperature_unit: 'fahrenheit',
        wind_speed_unit: 'mph',
        precipitation_unit: 'inch',
        start_date: '{date}',
        end_date: '{date}',
        timezone: 'America/New_York',
      },
    },
    jq: `.hourly as $h | [range(0; $h.time | length) | {time: $h.time[.],
      temp: $h.temperature_2m[.], feels: $h.apparent_temperature[.],
      rain: $h.precipitation[.], code: $h.weather_code[.], wind: $h.wind_speed_10m[.]}
      | select(.temp != null)]`,
    map: {
      id: '{{time}}',
      title: `{{temp|round}}°F, {{code|lookup:${WMO_CODES}}}`,
      time: '{{time}}',
      end: '{{time}}',
      fields: {
        'Feels like': '{{feels|round}} °F',
        Precipitation: '{{rain}} in',
        Wind: '{{wind|round}} mph',
      },
    },
  },
  {
    id: 'world-air-quality',
    name: 'Air Quality in World Cities',
    description:
      'Peak US AQI and average fine particulates (PM2.5) in 20 major cities, from Open-Meteo’s CAMS model.',
    homepage: 'https://open-meteo.com/en/docs/air-quality-api',
    category: 'Earth & Space',
    region: 'Global',
    request: {
      url: 'https://air-quality-api.open-meteo.com/v1/air-quality',
      params: {
        latitude: WEATHER_CITIES.map((c) => c[1]).join(','),
        longitude: WEATHER_CITIES.map((c) => c[2]).join(','),
        hourly: 'us_aqi,pm2_5',
        start_date: '{date}',
        end_date: '{date}',
        timezone: 'auto',
      },
    },
    jq: `${JSON.stringify(WEATHER_CITIES.map((c) => c[0]))} as $names
      | [to_entries[] | .key as $i | .value | {city: $names[$i], lat: .latitude, lon: .longitude,
          aqi: ([.hourly.us_aqi[] | select(. != null)] | max),
          pm25: ([.hourly.pm2_5[] | select(. != null)] | if length > 0 then add / length else null end)}
        | select(.aqi != null)
        | .level = (if .aqi <= 50 then "good" elif .aqi <= 100 then "moderate"
            elif .aqi <= 150 then "unhealthy for sensitive groups" elif .aqi <= 200 then "unhealthy"
            elif .aqi <= 300 then "very unhealthy" else "hazardous" end)]`,
    window: 'none',
    notes: 'Modelled, not measured.',
    map: {
      id: '{{city}}',
      title: '{{city}}: AQI {{aqi}}, {{level}}',
      fields: {
        'Peak US AQI': '{{aqi}}',
        'Mean PM2.5': '{{pm25|fixed:1}} µg/m³',
      },
      lat: '{{lat}}',
      lon: '{{lon}}',
    },
  },
  {
    id: 'solar-flares',
    name: 'Solar Flares',
    description: 'X-ray flares on the Sun detected by NOAA’s GOES satellites.',
    homepage: 'https://www.swpc.noaa.gov/products/goes-x-ray-flux',
    category: 'Earth & Space',
    region: 'Space',
    request: {
      url: 'https://services.swpc.noaa.gov/json/goes/primary/xray-flares-7-day.json',
    },
    notes: 'The last 7 days only.',
    map: {
      id: '{{begin_time}}',
      title: '{{max_class}} solar flare',
      time: '{{begin_time}}',
      end: '{{end_time}}',
      fields: {
        Peak: '{{max_time|slice:11:16}} UTC',
        'Peak class': '{{max_class}}',
        'Start class': '{{begin_class}}',
        Satellite: 'GOES-{{satellite}}',
      },
    },
  },
  {
    id: 'ingv-earthquakes',
    name: 'Italian Earthquakes',
    description:
      'Earthquakes of magnitude 2 and up in and around Italy, from the INGV seismic network.',
    homepage: 'https://terremoti.ingv.it/',
    category: 'Earth & Space',
    region: 'Italy',
    timezone: 'Europe/Rome',
    request: {
      url: 'https://webservices.ingv.it/fdsnws/event/1/query',
      params: {
        format: 'geojson',
        starttime: '{date-1}T22:00:00',
        endtime: '{date+1}T00:00:00',
        minmag: 2,
      },
    },
    map: {
      items: 'features',
      id: '{{properties.eventId}}',
      title: 'M{{properties.mag}} {{properties.place}}',
      time: '{{properties.time}}Z',
      url: 'https://terremoti.ingv.it/event/{{properties.eventId}}',
      fields: {
        Magnitude: '{{properties.mag}} {{properties.magType}}',
        Depth: '{{geometry.coordinates.2}} km',
        Event: '{{properties.eventId}}',
      },
      lat: '{{geometry.coordinates.1}}',
      lon: '{{geometry.coordinates.0}}',
    },
  },
  {
    id: 'uk-flood-warnings',
    name: 'England Flood Warnings',
    description:
      'Flood alerts and warnings in force from the Environment Agency.',
    homepage: 'https://check-for-flooding.service.gov.uk/',
    category: 'Earth & Space',
    region: 'United Kingdom',
    timezone: 'Europe/London',
    request: {
      url: 'https://environment.data.gov.uk/flood-monitoring/id/floods',
    },
    notes: 'Only alerts in force right now, so past days are empty.',
    map: {
      items: 'items',
      id: '{{floodAreaID}}',
      title: '{{severity}}: {{description}}',
      time: '{{timeRaised}}',
      body: '{{message|text}}',
      fields: {
        Severity: '{{severity}}',
        Area: '{{eaAreaName}}',
        County: '{{floodArea.county}}',
        River: '{{floodArea.riverOrSea}}',
      },
    },
  },
  ...DONKI_FEEDS.map(([type, id, name, description, title]): Adapter => ({
    id,
    name,
    description,
    homepage: 'https://kauai.ccmc.gsfc.nasa.gov/DONKI/',
    category: 'Earth & Space',
    region: 'Space',
    request: {
      url: `https://api.nasa.gov/DONKI/${type}`,
      params: {
        startDate: '{date}',
        endDate: '{date}',
        api_key: '{secret:DATA_GOV_API_KEY|DEMO_KEY}',
      },
    },
    key: DATA_GOV_KEY,
    map: {
      id: `{{activityID ?? ${type.toLowerCase()}ID}}`,
      title,
      time: '{{startTime ?? eventTime}}',
      url: '{{link}}',
      body: '{{note}}',
      fields: {
        Source: '{{sourceLocation}}',
        Region: '{{activeRegionNum}}',
        Location: '{{location}}',
        Instruments: '{{instruments|pluck:displayName|join}}',
      },
    },
  })),
  {
    id: 'space-weather-notifications',
    name: 'Space Weather Notifications',
    description:
      'Alerts and reports from NASA’s Moon to Mars Space Weather Analysis Office.',
    homepage: 'https://kauai.ccmc.gsfc.nasa.gov/DONKI/',
    category: 'Earth & Space',
    region: 'Space',
    request: {
      url: 'https://api.nasa.gov/DONKI/notifications',
      params: {
        startDate: '{date}',
        endDate: '{date}',
        type: 'all',
        api_key: '{secret:DATA_GOV_API_KEY|DEMO_KEY}',
      },
    },
    key: DATA_GOV_KEY,
    map: {
      id: '{{messageID}}',
      title:
        '{{messageType|lookup:FLR=Solar flare,SEP=Solar energetic particles,CME=Coronal mass ejection,IPS=Interplanetary shock,MPC=Magnetopause crossing,GST=Geomagnetic storm,RBE=Radiation belt enhancement,HSS=High-speed stream,Report=Weekly report}}',
      time: '{{messageIssueTime}}',
      url: '{{messageURL}}',
      body: '{{messageBody|after:"## Summary:"|text|truncate:600}}',
      fields: { Type: '{{messageType}}', Message: '{{messageID}}' },
    },
  },
]

const preprints = (
  server: 'biorxiv' | 'medrxiv',
  name: string,
  description: string,
): Adapter => ({
  id: server,
  name,
  description,
  homepage: `https://api.biorxiv.org/`,
  category: 'Science & Research',
  region: 'Global',
  request: {
    // 30 preprints a page: fetch the first ten pages in one go.
    url: Array.from(
      { length: 10 },
      (_, i) =>
        `https://api.biorxiv.org/details/${server}/{date}/{date}/${i * 30}`,
    ),
  },
  jq: '[.[].collection[]?] | unique_by(.doi)',
  limit: 300,
  notes: 'Up to 300 preprints a day.',
  map: {
    id: '{{doi}}',
    title: '{{title}}',
    time: '{{date}}',
    url: 'https://doi.org/{{doi}}',
    body: '{{abstract}}',
    fields: {
      Authors: '{{authors|truncate:200}}',
      Category: '{{category|capitalize}}',
      Version: '{{version}}',
      Type: '{{type|capitalize}}',
      Institution: '{{author_corresponding_institution}}',
    },
  },
})

export const moreScience: Adapter[] = [
  preprints(
    'biorxiv',
    'bioRxiv Preprints',
    'New and revised biology preprints posted to bioRxiv.',
  ),
  preprints(
    'medrxiv',
    'medRxiv Preprints',
    'New and revised health-science preprints posted to medRxiv.',
  ),
  {
    id: 'nvd-cves',
    name: 'New CVEs',
    description:
      'Software vulnerabilities published to the National Vulnerability Database.',
    homepage: 'https://nvd.nist.gov/developers/vulnerabilities',
    category: 'Science & Research',
    region: 'Global',
    request: {
      url: 'https://services.nvd.nist.gov/rest/json/cves/2.0',
      params: {
        pubStartDate: '{date}T00:00:00.000Z',
        pubEndDate: '{date+1}T00:00:00.000Z',
        resultsPerPage: 2000,
      },
    },
    notes: 'The first 2,000 CVEs of the day.',
    map: {
      items: 'vulnerabilities',
      id: '{{cve.id}}',
      title: '{{cve.id}}: {{cve.descriptions.0.value|truncate:100}}',
      time: '{{cve.published}}',
      url: 'https://nvd.nist.gov/vuln/detail/{{cve.id}}',
      body: '{{cve.descriptions.0.value}}',
      fields: {
        'CVSS 3.1':
          '{{cve.metrics.cvssMetricV31.0.cvssData.baseScore}} {{cve.metrics.cvssMetricV31.0.cvssData.baseSeverity|lower}}',
        'CVSS 4.0':
          '{{cve.metrics.cvssMetricV40.0.cvssData.baseScore}} {{cve.metrics.cvssMetricV40.0.cvssData.baseSeverity|lower}}',
        Weakness: '{{cve.weaknesses.0.description.0.value}}',
        Source: '{{cve.sourceIdentifier}}',
      },
    },
  },
  {
    id: 'cisa-kev',
    name: 'Known Exploited Vulnerabilities',
    description:
      'Vulnerabilities CISA added to its catalog of flaws being exploited in the wild.',
    homepage: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
    category: 'Science & Research',
    region: 'Global',
    timezone: 'America/New_York',
    request: {
      url: 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json',
    },
    jq: '[.vulnerabilities[] | select(.dateAdded == $date)]',
    map: {
      id: '{{cveID}}',
      title: '{{cveID}}: {{vulnerabilityName}}',
      url: 'https://nvd.nist.gov/vuln/detail/{{cveID}}',
      body: '{{shortDescription}}',
      fields: {
        Vendor: '{{vendorProject}}',
        Product: '{{product}}',
        'Fix by': '{{dueDate}}',
        Ransomware: '{{knownRansomwareCampaignUse}}',
        Action: '{{requiredAction}}',
      },
    },
  },
  {
    id: 'github-advisories',
    name: 'GitHub Security Advisories',
    description:
      'Reviewed advisories for open-source packages (npm, PyPI, Go, Maven…) in the GitHub Advisory Database.',
    homepage: 'https://github.com/advisories',
    category: 'Science & Research',
    region: 'Global',
    request: {
      url: 'https://api.github.com/advisories',
      params: { published: '{date}', per_page: 100 },
    },
    notes:
      'The first 100 advisories. GitHub allows 60 anonymous requests an hour.',
    map: {
      id: '{{ghsa_id}}',
      title: '{{summary}}',
      time: '{{published_at}}',
      url: '{{html_url}}',
      body: '{{description|truncate:1200}}',
      fields: {
        Severity: '{{severity|capitalize}}',
        Package: '{{vulnerabilities.0.package.name}}',
        Ecosystem: '{{vulnerabilities.0.package.ecosystem}}',
        CVE: '{{cve_id}}',
        Advisory: '{{ghsa_id}}',
      },
    },
  },
]

export const moreGovernment: Adapter[] = [
  {
    id: 'federal-register-public-inspection',
    name: 'Federal Register Public Inspection',
    description:
      'Documents on public inspection: tomorrow’s Federal Register, available today.',
    homepage: 'https://www.federalregister.gov/public-inspection/current',
    category: 'Government & Law',
    region: 'United States',
    timezone: 'America/New_York',
    request: {
      url: 'https://www.federalregister.gov/api/v1/public-inspection-documents.json',
      params: { 'conditions[available_on]': '{date}', per_page: 1000 },
    },
    notes: 'Business days only.',
    map: {
      items: 'results',
      id: '{{document_number}}',
      title: '{{title|trim}}',
      url: '{{html_url}}',
      fields: {
        Type: '{{type}}',
        Agencies: '{{agency_names|join}}',
        Filing: '{{filing_type|capitalize}}',
        Filed: '{{filed_at|slice:0:16|replace:T:" "}}',
        Publishes: '{{publication_date}}',
        Pages: '{{num_pages}}',
      },
    },
  },
  {
    id: 'regulations-gov',
    name: 'Regulations.gov Documents',
    description:
      'Rules, notices, supporting materials and other documents posted to federal dockets.',
    homepage: 'https://open.gsa.gov/api/regulationsgov/',
    category: 'Government & Law',
    region: 'United States',
    timezone: 'America/New_York',
    request: {
      url: 'https://api.regulations.gov/v4/documents',
      params: {
        'filter[postedDate]': '{date}',
        'page[size]': 250,
        api_key: '{secret:DATA_GOV_API_KEY|DEMO_KEY}',
      },
    },
    key: DATA_GOV_KEY,
    notes: 'First 250 documents of the day.',
    map: {
      items: 'data',
      id: '{{id}}',
      title: '{{attributes.title}}',
      url: 'https://www.regulations.gov/document/{{id}}',
      fields: {
        Type: '{{attributes.documentType}}',
        Subtype: '{{attributes.subtype}}',
        Agency: '{{attributes.agencyId}}',
        Docket: '{{attributes.docketId}}',
        'Comments close': '{{attributes.commentEndDate|slice:0:10}}',
        Document: '{{id}}',
      },
    },
  },
  {
    id: 'fcc-ecfs',
    name: 'FCC Filings',
    description:
      'Comments and filings submitted to FCC proceedings through ECFS.',
    homepage: 'https://www.fcc.gov/ecfs/',
    category: 'Government & Law',
    region: 'United States',
    timezone: 'America/New_York',
    request: {
      url: 'https://publicapi.fcc.gov/ecfs/filings?date_received=[gte]{date}[lt]{date+1}',
      params: {
        limit: 1000,
        sort: 'date_received,ASC',
        api_key: '{secret:DATA_GOV_API_KEY|DEMO_KEY}',
      },
    },
    key: DATA_GOV_KEY,
    map: {
      items: 'filing',
      id: '{{id_submission}}',
      title:
        '{{submissiontype.description|lower|capitalize}} by {{filers|pluck:name|join}}',
      time: '{{date_received}}',
      url: 'https://www.fcc.gov/ecfs/search/search-filings/filing/{{id_submission}}',
      body: '{{brief_comment_summary ?? text_data|truncate:1200}}',
      fields: {
        Proceeding:
          '{{proceedings|pluck:name|join}}{{proceedings.0.description|prefix:": "}}',
        Filers: '{{filers|pluck:name|join}}',
        Authors: '{{authors|pluck:name|join}}',
        Express: '{{express_comment|yesno}}',
      },
    },
  },
  {
    id: 'gov-uk-publications',
    name: 'GOV.UK Publications',
    description:
      'Guidance, news, statistics, consultations and other pages published on GOV.UK.',
    homepage: 'https://www.gov.uk/search/all',
    category: 'Government & Law',
    region: 'United Kingdom',
    timezone: 'Europe/London',
    request: {
      url: 'https://www.gov.uk/api/search.json?fields=title&fields=link&fields=public_timestamp&fields=format&fields=organisations&fields=description',
      params: {
        filter_public_timestamp: 'from:{date},to:{date}',
        count: 1000,
        order: 'public_timestamp',
      },
    },
    map: {
      items: 'results',
      // HMRC republishes hundreds of internal manual pages at a time.
      where: [{ value: '{{format}}', notIn: ['hmrc_manual_section'] }],
      id: '{{link}}',
      title: '{{title}}',
      time: '{{public_timestamp}}',
      url: 'https://www.gov.uk{{link}}',
      body: '{{description}}',
      fields: {
        Format: '{{format|replace:_:" "|capitalize}}',
        Organisations: '{{organisations|pluck:title|join}}',
      },
    },
  },
  {
    id: 'uk-lords-divisions',
    name: 'UK House of Lords Votes',
    description: 'Recorded divisions (votes) in the House of Lords.',
    homepage: 'https://lordsvotes-api.parliament.uk/index.html',
    category: 'Government & Law',
    region: 'United Kingdom',
    timezone: 'Europe/London',
    request: {
      url: 'https://lordsvotes-api.parliament.uk/data/Divisions/search',
      params: {
        'queryParameters.startDate': '{date}',
        'queryParameters.endDate': '{date}',
      },
    },
    map: {
      id: '{{divisionId}}',
      title: '{{title}}',
      time: '{{remoteVotingStart ?? date}}',
      url: 'https://votes.parliament.uk/votes/lords/division/{{divisionId}}',
      body: '{{amendmentMotionNotes|text}}',
      fields: {
        Content: '{{authoritativeContentCount}}',
        'Not content': '{{authoritativeNotContentCount}}',
        'Government won': '{{isGovernmentWin|yesno}}',
        Division: 'No. {{number}}',
      },
    },
  },
  {
    id: 'federal-register-effective',
    name: 'Rules Taking Effect',
    description:
      'Federal Register documents with an effective date of that day.',
    homepage: 'https://www.federalregister.gov/developers/documentation/api/v1',
    category: 'Government & Law',
    region: 'United States',
    request: {
      url: 'https://www.federalregister.gov/api/v1/documents.json?fields[]=document_number&fields[]=title&fields[]=type&fields[]=abstract&fields[]=html_url&fields[]=publication_date&fields[]=agencies',
      params: { 'conditions[effective_date][is]': '{date}', per_page: 1000 },
    },
    map: {
      items: 'results',
      id: '{{document_number}}',
      title: '{{title}}',
      url: '{{html_url}}',
      body: '{{abstract}}',
      fields: {
        Type: '{{type}}',
        Agencies: '{{agencies|pluck:name|join}}',
        Published: '{{publication_date}}',
        Document: '{{document_number}}',
      },
    },
  },
  {
    id: 'federal-register-comments-closing',
    name: 'Comment Periods Closing',
    description:
      'Proposed rules and notices whose public comment period ends that day.',
    homepage: 'https://www.federalregister.gov/developers/documentation/api/v1',
    category: 'Government & Law',
    region: 'United States',
    request: {
      url: 'https://www.federalregister.gov/api/v1/documents.json?fields[]=document_number&fields[]=title&fields[]=type&fields[]=abstract&fields[]=html_url&fields[]=publication_date&fields[]=agencies&fields[]=regulations_dot_gov_url',
      params: { 'conditions[comment_date][is]': '{date}', per_page: 1000 },
    },
    map: {
      items: 'results',
      id: '{{document_number}}',
      title: '{{title}}',
      url: '{{regulations_dot_gov_url ?? html_url}}',
      body: '{{abstract}}',
      fields: {
        Type: '{{type}}',
        Agencies: '{{agencies|pluck:name|join}}',
        Published: '{{publication_date}}',
        Document: '{{document_number}}',
      },
    },
  },
  {
    id: 'uk-written-statements',
    name: 'UK Written Ministerial Statements',
    description:
      'Statements ministers made to the House of Commons and House of Lords in writing.',
    homepage: 'https://questions-statements.parliament.uk/written-statements',
    category: 'Government & Law',
    region: 'United Kingdom',
    timezone: 'Europe/London',
    request: {
      url: 'https://questions-statements-api.parliament.uk/api/writtenstatements/statements',
      params: { madeWhenFrom: '{date}', madeWhenTo: '{date}', take: 200 },
    },
    map: {
      items: 'results',
      id: '{{value.id}}',
      title: '{{value.title}}',
      time: '{{value.dateMade|slice:0:10}}',
      url: 'https://questions-statements.parliament.uk/written-statements/detail/{{value.dateMade|slice:0:10}}/{{value.uin}}',
      body: '{{value.text|text}}',
      fields: {
        House: '{{value.house}}',
        Department: '{{value.answeringBodyName}}',
        Reference: '{{value.uin}}',
      },
    },
  },
  {
    id: 'congress-bills',
    name: 'Congress: Bill Activity',
    description:
      'Bills and resolutions with new actions or text in the US Congress, from the Congress.gov API.',
    homepage: 'https://www.congress.gov/',
    category: 'Government & Law',
    region: 'United States',
    timezone: 'America/New_York',
    request: {
      url: 'https://api.congress.gov/v3/bill',
      params: {
        fromDateTime: '{date}T00:00:00Z',
        toDateTime: '{date+1}T00:00:00Z',
        limit: 250,
        api_key: '{secret:DATA_GOV_API_KEY|DEMO_KEY}',
      },
    },
    key: DATA_GOV_KEY,
    notes: 'Bills updated that day: the first 250.',
    map: {
      items: 'bills',
      id: '{{congress}}-{{type}}-{{number}}',
      title: '{{type}} {{number}}: {{title}}',
      url: 'https://www.congress.gov/bill/{{congress}}th-congress/{{type|lookup:HR=house-bill,S=senate-bill,HRES=house-resolution,SRES=senate-resolution,HJRES=house-joint-resolution,SJRES=senate-joint-resolution,HCONRES=house-concurrent-resolution,SCONRES=senate-concurrent-resolution}}/{{number}}',
      fields: {
        'Latest action': '{{latestAction.text}}',
        'Action date': '{{latestAction.actionDate}}',
        Chamber: '{{originChamber}}',
        Congress: '{{congress}}',
      },
    },
  },
  {
    id: 'congress-nominations',
    name: 'Congress: Nominations',
    description:
      'Presidential nominations with new Senate actions, from the Congress.gov API.',
    homepage: 'https://www.congress.gov/nominations',
    category: 'Government & Law',
    region: 'United States',
    timezone: 'America/New_York',
    request: {
      url: 'https://api.congress.gov/v3/nomination',
      params: {
        fromDateTime: '{date}T00:00:00Z',
        toDateTime: '{date+1}T00:00:00Z',
        limit: 250,
        api_key: '{secret:DATA_GOV_API_KEY|DEMO_KEY}',
      },
    },
    key: DATA_GOV_KEY,
    map: {
      items: 'nominations',
      id: '{{citation}}',
      title: '{{description ?? citation}}',
      url: 'https://www.congress.gov/nomination/{{congress}}th-congress/{{number}}',
      fields: {
        'Latest action': '{{latestAction.text}}',
        Organization: '{{organization}}',
        Received: '{{receivedDate}}',
        Citation: '{{citation}}',
      },
    },
  },
  {
    id: 'uk-early-day-motions',
    name: 'UK Early Day Motions',
    description:
      'Motions tabled by MPs in the House of Commons to draw attention to an issue.',
    homepage: 'https://edm.parliament.uk/',
    category: 'Government & Law',
    region: 'United Kingdom',
    timezone: 'Europe/London',
    request: {
      url: 'https://oralquestionsandmotions-api.parliament.uk/EarlyDayMotions/list',
      params: {
        'parameters.tabledStartDate': '{date}',
        'parameters.tabledEndDate': '{date}',
        'parameters.take': 100,
      },
    },
    map: {
      items: 'Response',
      id: '{{Id}}',
      title: '{{Title}}',
      url: 'https://edm.parliament.uk/early-day-motion/{{Id}}',
      body: '{{MotionText|text}}',
      fields: {
        Sponsor: '{{PrimarySponsor.Name}}',
        Party: '{{PrimarySponsor.Party}}',
        Signatures: '{{SponsorsCount}}',
        Number: '{{UIN}}',
      },
    },
  },
  {
    id: 'uk-bills',
    name: 'UK Parliament Bills',
    description: 'Bills moving through the UK Parliament, by last update.',
    homepage: 'https://bills.parliament.uk/',
    category: 'Government & Law',
    region: 'United Kingdom',
    timezone: 'Europe/London',
    request: {
      url: 'https://bills-api.parliament.uk/api/v1/Bills',
      params: { SortOrder: 'DateUpdatedDescending', Take: 100 },
    },
    notes:
      'The API lists bills by when they last changed, so only recent days fill in.',
    map: {
      items: 'items',
      id: '{{billId}}',
      title: '{{shortTitle}}',
      time: '{{lastUpdate}}',
      url: 'https://bills.parliament.uk/bills/{{billId}}',
      fields: {
        Stage: '{{currentStage.description}}',
        House: '{{currentHouse}}',
        Origin: '{{originatingHouse}}',
        Act: '{{isAct|yesno}}',
      },
    },
  },
  {
    id: 'uk-petitions',
    name: 'UK Parliament Petitions',
    description:
      'Petitions newly opened for signatures on the UK Parliament site.',
    homepage: 'https://petition.parliament.uk/',
    category: 'Government & Law',
    region: 'United Kingdom',
    timezone: 'Europe/London',
    request: {
      url: 'https://petition.parliament.uk/petitions.json?state=recent',
    },
    notes:
      'The 50 most recently opened petitions, so only recent days fill in.',
    map: {
      items: 'data',
      id: '{{id}}',
      title: '{{attributes.action}}',
      time: '{{attributes.opened_at}}',
      url: 'https://petition.parliament.uk/petitions/{{id}}',
      body: '{{attributes.background}}',
      fields: {
        Signatures: '{{attributes.signature_count|number}}',
        State: '{{attributes.state}}',
      },
    },
  },
]

export const moreHealth: Adapter[] = [
  {
    id: 'cpsc-recalls',
    name: 'Consumer Product Recalls',
    description:
      'Recalls announced by the US Consumer Product Safety Commission.',
    homepage: 'https://www.cpsc.gov/Recalls',
    category: 'Health & Safety',
    region: 'United States',
    request: {
      url: 'https://www.saferproducts.gov/RestWebServices/Recall',
      params: {
        format: 'json',
        RecallDateStart: '{date}',
        RecallDateEnd: '{date}',
      },
    },
    map: {
      id: '{{RecallID}}',
      title: '{{Title}}',
      time: '{{RecallDate|slice:0:10}}',
      url: '{{URL}}',
      image: '{{Images.0.URL}}',
      body: '{{Description}}',
      fields: {
        Hazard: '{{Hazards|pluck:Name|join}}',
        Remedy: '{{Remedies|pluck:Name|join}}',
        Units: '{{Products.0.NumberOfUnits}}',
        Manufacturer: '{{Manufacturers|pluck:Name|join}}',
        'Sold at': '{{Retailers|pluck:Name|join}}',
        Recall: '{{RecallNumber}}',
      },
    },
  },
  socrata({
    id: 'nhtsa-recalls',
    name: 'Vehicle Recalls',
    description: 'Vehicle and equipment safety recalls received by NHTSA.',
    category: 'Health & Safety',
    region: 'United States',
    timezone: 'America/New_York',
    domain: 'data.transportation.gov',
    dataset: '6axg-epim',
    dateField: 'report_received_date',
    homepage: 'https://www.nhtsa.gov/recalls',
    notes: 'Published with a lag of a week or more.',
    map: {
      id: '{{nhtsa_id}}',
      title: '{{manufacturer}}: {{subject}}',
      url: '{{recall_link.url}}',
      body: '{{defect_summary}}',
      fields: {
        Component: '{{component}}',
        'Potentially affected': '{{potentially_affected|number}}',
        Type: '{{recall_type}}',
        Campaign: '{{nhtsa_id}}',
      },
    },
  }),
  {
    id: 'who-outbreak-news',
    name: 'WHO Disease Outbreak News',
    description:
      'The World Health Organization’s reports on confirmed and suspected outbreaks.',
    homepage: 'https://www.who.int/emergencies/disease-outbreak-news',
    category: 'Health & Safety',
    region: 'Global',
    request: {
      url: 'https://www.who.int/api/news/diseaseoutbreaknews',
      params: {
        $filter:
          'PublicationDate ge {date}T00:00:00Z and PublicationDate lt {date+1}T00:00:00Z',
      },
    },
    map: {
      items: 'value',
      id: '{{Id}}',
      title: '{{OverrideTitle ?? Title}}',
      time: '{{PublicationDate}}',
      url: 'https://www.who.int/emergencies/disease-outbreak-news/item/{{UrlName}}',
      body: '{{Summary|text}}',
      fields: { Report: '{{DonId ?? UrlName}}' },
    },
  },
  {
    id: 'fda-510k',
    name: 'FDA Device Clearances (510k)',
    description:
      'Medical devices cleared by the FDA as substantially equivalent to ones already sold.',
    homepage: 'https://open.fda.gov/apis/device/510k/',
    category: 'Health & Safety',
    region: 'United States',
    request: {
      url: 'https://api.fda.gov/device/510k.json',
      params: { search: 'decision_date:{date:YYYYMMDD}', limit: 1000 },
      notFoundIsEmpty: true,
    },
    notes: 'Updated weekly.',
    map: {
      items: 'results',
      id: '{{k_number}}',
      title: '{{device_name}}',
      time: '{{decision_date}}',
      url: 'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID={{k_number}}',
      fields: {
        Applicant: '{{applicant}}',
        Decision: '{{decision_description}}',
        Panel: '{{advisory_committee_description}}',
        'Product code': '{{product_code}}',
        Received: '{{date_received}}',
        Number: '{{k_number}}',
      },
    },
  },
  {
    id: 'fda-pma',
    name: 'FDA Device Approvals (PMA)',
    description:
      'Premarket approval decisions for high-risk medical devices, including supplements.',
    homepage: 'https://open.fda.gov/apis/device/pma/',
    category: 'Health & Safety',
    region: 'United States',
    request: {
      url: 'https://api.fda.gov/device/pma.json',
      params: { search: 'decision_date:{date:YYYYMMDD}', limit: 1000 },
      notFoundIsEmpty: true,
    },
    notes: 'Updated weekly.',
    map: {
      items: 'results',
      id: '{{pma_number}}{{supplement_number}}',
      title: '{{trade_name}}{{supplement_reason|prefix:": "}}',
      time: '{{decision_date}}',
      url: 'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpma/pma.cfm?id={{pma_number}}{{supplement_number}}',
      body: '{{ao_statement}}',
      fields: {
        Device: '{{generic_name}}',
        Applicant: '{{applicant}}',
        Decision: '{{decision_code}}',
        Supplement: '{{supplement_type}}',
        Number: '{{pma_number}}{{supplement_number}}',
      },
    },
  },
  {
    id: 'fda-drug-approvals',
    name: 'FDA Drug Approvals',
    description:
      'Drugs@FDA applications with an approval or other action that day: new drugs, generics and label changes.',
    homepage: 'https://open.fda.gov/apis/drug/drugsfda/',
    category: 'Health & Safety',
    region: 'United States',
    request: {
      url: 'https://api.fda.gov/drug/drugsfda.json',
      params: {
        search: 'submissions.submission_status_date:{date:YYYYMMDD}',
        limit: 1000,
      },
      notFoundIsEmpty: true,
    },
    notes: 'Updated weekly.',
    map: {
      items: 'results',
      id: '{{application_number}}',
      title:
        '{{products.0.brand_name|lower|capitalize}} ({{products.0.active_ingredients|pluck:name|join|lower}})',
      url: 'https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo={{application_number|after:A}}',
      fields: {
        Sponsor: '{{sponsor_name}}',
        Form: '{{products.0.dosage_form|lower}}',
        Route: '{{products.0.route|lower}}',
        Application: '{{application_number}}',
      },
    },
  },
  {
    id: 'uk-food-alerts',
    name: 'UK Food Alerts',
    description:
      'Product recalls and allergy alerts from the UK Food Standards Agency.',
    homepage: 'https://www.food.gov.uk/news-alerts/search/alerts',
    category: 'Health & Safety',
    region: 'United Kingdom',
    timezone: 'Europe/London',
    request: {
      url: 'https://data.food.gov.uk/food-alerts/id',
      params: { since: '{date}T00:00:00Z', _limit: 100 },
    },
    map: {
      items: 'items',
      id: '{{notation}}',
      title: '{{title}}',
      time: '{{created}}',
      url: '{{alertURL}}',
      fields: {
        Business: '{{reportingBusiness.commonName}}',
        Alert: '{{notation}}',
      },
    },
  },
]

const tvmaze = (
  id: string,
  name: string,
  description: string,
  path: string,
  show: string,
  network: string,
): Adapter => ({
  id,
  name,
  description,
  homepage: 'https://www.tvmaze.com/api',
  category: 'Culture & Media',
  region: 'United States',
  timezone: 'America/New_York',
  request: {
    url: `https://api.tvmaze.com/${path}`,
    params: { date: '{date}', country: 'US' },
  },
  map: {
    id: '{{id}}',
    title: `{{${show}.name}}: {{name}}`,
    time: '{{airstamp}}',
    url: '{{url}}',
    image: `{{image.medium ?? ${show}.image.medium}}`,
    body: `{{summary ?? ${show}.summary|text}}`,
    fields: {
      Network: `{{${network}}}`,
      Episode: 'S{{season}} E{{number}}',
      Runtime: '{{runtime|suffix:" min"}}',
      Genres: `{{${show}.genres|join}}`,
    },
  },
})

export const moreCulture: Adapter[] = [
  tvmaze(
    'tv-schedule',
    'TV Schedule',
    'Episodes airing on US broadcast and cable networks, from TVmaze.',
    'schedule',
    'show',
    'show.network.name',
  ),
  tvmaze(
    'streaming-premieres',
    'Streaming Releases',
    'Episodes released by US streaming services, from TVmaze.',
    'schedule/web',
    '_embedded.show',
    '_embedded.show.webChannel.name',
  ),
  {
    id: 'wikipedia-featured',
    name: 'Wikipedia Featured Content',
    description: 'Wikipedia’s featured article and picture of the day.',
    homepage: 'https://en.wikipedia.org/wiki/Main_Page',
    category: 'Culture & Media',
    region: 'Global',
    request: {
      url: 'https://en.wikipedia.org/api/rest_v1/feed/featured/{date:YYYY}/{date:MM}/{date:DD}',
    },
    jq: `[(.tfa | select(.) | {kind: "Featured article", title: .titles.normalized,
          body: .extract, url: .content_urls.desktop.page, image: .thumbnail.source}),
        (.image | select(.) | {kind: "Picture of the day", title: (.description.text // .title),
          body: .credit.text, url: .file_page, image: .thumbnail.source})]`,
    window: 'none',
    map: {
      id: '{{kind}}-{{url}}',
      title: '{{kind}}: {{title}}',
      url: '{{url}}',
      image: '{{image}}',
      body: '{{body|text}}',
    },
  },
  {
    id: 'show-hn',
    name: 'Show HN',
    description:
      'Projects people shared on Hacker News with “Show HN”, via Algolia.',
    homepage: 'https://news.ycombinator.com/show',
    category: 'Culture & Media',
    region: 'Global',
    request: {
      url: 'https://hn.algolia.com/api/v1/search_by_date',
      params: {
        tags: 'show_hn',
        numericFilters: 'created_at_i>={date:unix},created_at_i<{date+1:unix}',
        hitsPerPage: 1000,
      },
    },
    map: {
      items: 'hits',
      id: '{{objectID}}',
      title: '{{title|after:"Show HN: "}}',
      time: '{{created_at_i}}',
      url: '{{url ?? story_url}}',
      fields: {
        Points: '{{points}}',
        Comments: '{{num_comments}}',
        By: '{{author}}',
        Discussion: 'https://news.ycombinator.com/item?id={{objectID}}',
      },
    },
  },
  {
    id: 'stack-overflow',
    name: 'Stack Overflow Questions',
    description:
      'The 100 highest-voted Stack Overflow questions asked that day.',
    homepage: 'https://stackoverflow.com/questions',
    category: 'Culture & Media',
    region: 'Global',
    request: {
      url: 'https://api.stackexchange.com/2.3/questions',
      params: {
        fromdate: '{date:unix}',
        todate: '{date+1:unix}',
        order: 'desc',
        sort: 'votes',
        site: 'stackoverflow',
        pagesize: 100,
      },
    },
    notes: 'Anonymous use is limited to 300 requests a day.',
    map: {
      items: 'items',
      id: '{{question_id}}',
      title: '{{title|text}}',
      time: '{{creation_date}}',
      url: '{{link}}',
      fields: {
        Score: '{{score}}',
        Answers: '{{answer_count}}',
        Views: '{{view_count|number}}',
        Tags: '{{tags|join}}',
        Answered: '{{is_answered|yesno}}',
      },
    },
  },
  ...STACK_EXCHANGE_SITES.map(([site, name, host]): Adapter => ({
    id: `stackexchange-${site.split('.')[0]}`,
    name,
    description: `The 100 highest-voted questions asked that day on ${name}.`,
    homepage: `https://${host}/questions`,
    category: 'Culture & Media',
    region: 'Global',
    request: {
      url: 'https://api.stackexchange.com/2.3/questions',
      params: {
        fromdate: '{date:unix}',
        todate: '{date+1:unix}',
        order: 'desc',
        sort: 'votes',
        site,
        pagesize: 100,
      },
    },
    notes:
      'Anonymous use is limited to 300 requests a day, shared across all Stack Exchange sites.',
    map: {
      items: 'items',
      id: '{{question_id}}',
      title: '{{title|text}}',
      time: '{{creation_date}}',
      url: '{{link}}',
      fields: {
        Score: '{{score}}',
        Answers: '{{answer_count}}',
        Views: '{{view_count|number}}',
        Tags: '{{tags|join}}',
        Answered: '{{is_answered|yesno}}',
      },
    },
  })),
  lottery(
    'powerball',
    'Powerball',
    'Powerball winning numbers; the last number is the Powerball.',
    'd6yy-54nr',
    {
      'Power Play': '{{multiplier}}×',
      'Double Play': '{{double_play_winning_numbers}}',
    },
  ),
  lottery(
    'mega-millions',
    'Mega Millions',
    'Mega Millions winning numbers and Mega Ball.',
    '5xaw-6ayf',
    { 'Mega Ball': '{{mega_ball}}' },
  ),
  lottery(
    'millionaire-for-life',
    'Millionaire for Life',
    'Millionaire for Life winning numbers and Millionaire Ball.',
    'a4w9-a3tp',
    { 'Millionaire Ball': '{{mill_ball}}' },
  ),
  socrata({
    id: 'ny-quick-draw',
    name: 'NY Quick Draw',
    description:
      'New York Lottery’s keno-style game, drawn every four minutes.',
    category: 'Culture & Media',
    region: 'New York',
    timezone: 'America/New_York',
    domain: 'data.ny.gov',
    dataset: '7sqk-ycpk',
    dateField: 'draw_date',
    map: {
      id: '{{draw_number}}',
      title: 'Quick Draw: {{winning_numbers}}',
      time: '{{draw_date|slice:0:10}}T{{draw_time}}',
      fields: {
        Extra: '{{extra_multiplier|round}}×',
        'Money Dots':
          '{{money_dots_winning_number}} ({{money_dots_prize_amount}})',
        Draw: '{{draw_number}}',
      },
    },
  }),
  {
    id: 'ny-lottery',
    name: 'NY Lottery Draws',
    description:
      'New York Lottery’s Numbers, Win 4, Take 5, Lotto and Pick 10 results.',
    homepage: 'https://data.ny.gov/browse?q=lottery',
    category: 'Culture & Media',
    region: 'New York',
    timezone: 'America/New_York',
    request: {
      url: ['hsys-3def', 'dg63-4siq', '6nbc-h7bj', 'bycu-cw7c'].map(
        (d) =>
          `https://data.ny.gov/resource/${d}.json?$where=draw_date='{date}T00:00:00'`,
      ),
    },
    jq: `[(.[0][]? | ({game: "Numbers (midday)", numbers: .midday_daily}, {game: "Numbers (evening)", numbers: .evening_daily},
        {game: "Win 4 (midday)", numbers: .midday_win_4}, {game: "Win 4 (evening)", numbers: .evening_win_4})),
      (.[1][]? | ({game: "Take 5 (midday)", numbers: .midday_winning_numbers}, {game: "Take 5 (evening)", numbers: .evening_winning_numbers})),
      (.[2][]? | {game: "Lotto", numbers: .winning_numbers, bonus}),
      (.[3][]? | {game: "Pick 10", numbers: .winning_numbers})] | map(select(.numbers != null))`,
    window: 'none',
    map: {
      id: '{{game}}',
      title: '{{game}}: {{numbers}}',
      fields: { Bonus: '{{bonus}}' },
    },
  },
  {
    id: 'nps-events',
    name: 'National Park Events',
    description:
      'Ranger programs, guided walks and other events in US national parks.',
    homepage: 'https://www.nps.gov/planyourvisit/calendar.htm',
    category: 'Culture & Media',
    region: 'United States',
    request: {
      url: 'https://developer.nps.gov/api/v1/events',
      params: {
        api_key: '{secret:DATA_GOV_API_KEY|DEMO_KEY}',
        dateStart: '{date}',
        dateEnd: '{date}',
        pageSize: 50,
      },
    },
    key: DATA_GOV_KEY,
    notes:
      'The API returns at most 50 events per request: the first 50 of the day.',
    map: {
      items: 'data',
      id: '{{id}}',
      title: '{{title|text}}',
      url: '{{infourl ?? regresurl}}',
      body: '{{description|text|truncate:400}}',
      fields: {
        Park: '{{parkfullname}}',
        Time: '{{times.0.timestart}}{{times.0.timeend|prefix:" – "}}',
        Location: '{{location|text}}',
        Free: '{{isfree|yesno}}',
        Category: '{{category}}',
      },
      lat: '{{latitude}}',
      lon: '{{longitude}}',
    },
  },
  {
    id: 'github-new-repos',
    name: 'New GitHub Repos',
    description:
      'The most-starred GitHub repositories created on the day, via GitHub search.',
    homepage: 'https://github.com/search?q=stars%3A%3E10&type=repositories',
    category: 'Culture & Media',
    region: 'Global',
    request: {
      url: 'https://api.github.com/search/repositories',
      params: {
        q: 'created:{date} stars:>=10',
        sort: 'stars',
        order: 'desc',
        per_page: 50,
      },
      headers: { accept: 'application/vnd.github+json' },
    },
    notes:
      'Stars keep piling up after the day, so past days rank differently. GitHub allows 10 unauthenticated searches a minute.',
    map: {
      items: 'items',
      id: '{{id}}',
      title: '{{full_name}}',
      time: '{{created_at}}',
      url: '{{html_url}}',
      body: '{{description}}',
      fields: {
        Stars: '{{stargazers_count|number}}',
        Language: '{{language}}',
        Topics: '{{topics|join:", "}}',
        License: '{{license.spdx_id}}',
      },
    },
  },
  {
    id: 'ask-hn',
    name: 'Ask HN',
    description:
      'Questions people asked on Hacker News with “Ask HN”, via Algolia.',
    homepage: 'https://news.ycombinator.com/ask',
    category: 'Culture & Media',
    region: 'Global',
    request: {
      url: 'https://hn.algolia.com/api/v1/search_by_date',
      params: {
        tags: 'ask_hn',
        numericFilters: 'created_at_i>={date:unix},created_at_i<{date+1:unix}',
        hitsPerPage: 1000,
      },
    },
    map: {
      items: 'hits',
      id: '{{objectID}}',
      title: '{{title|after:"Ask HN: "}}',
      time: '{{created_at_i}}',
      url: 'https://news.ycombinator.com/item?id={{objectID}}',
      body: '{{story_text|text|truncate:400}}',
      fields: {
        Points: '{{points}}',
        Comments: '{{num_comments}}',
        By: '{{author}}',
      },
    },
  },
]

const CURRENCIES = [
  'EUR',
  'GBP',
  'JPY',
  'CNY',
  'CAD',
  'MXN',
  'AUD',
  'CHF',
  'INR',
  'KRW',
  'BRL',
  'ZAR',
]

export const moreEconomy: Adapter[] = [
  {
    id: 'exchange-rates',
    name: 'Exchange Rates',
    description:
      'European Central Bank reference rates against the US dollar, via Frankfurter.',
    homepage: 'https://frankfurter.dev/',
    category: 'Economy',
    region: 'Global',
    request: {
      url: 'https://api.frankfurter.app/{date}',
      params: { from: 'USD' },
    },
    // On weekends and holidays the API answers with the last business day.
    jq: 'if .date == $date then [.] else [] end',
    window: 'none',
    notes: 'Published on ECB business days around 16:00 CET.',
    map: {
      id: '{{date}}',
      title: '$1 = €{{rates.EUR}} · £{{rates.GBP}} · ¥{{rates.JPY}}',
      url: 'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html',
      fields: Object.fromEntries(CURRENCIES.map((c) => [c, `{{rates.${c}}}`])),
    },
  },
  {
    id: 'treasury-cash',
    name: 'Treasury Daily Cash',
    description:
      'The US Treasury General Account balance, deposits and withdrawals, from the Daily Treasury Statement.',
    homepage:
      'https://fiscaldata.treasury.gov/datasets/daily-treasury-statement/',
    category: 'Economy',
    region: 'United States',
    request: {
      url: 'https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/dts/operating_cash_balance',
      params: { filter: 'record_date:eq:{date}' },
    },
    jq: `.data | map({key: (.account_type | ascii_downcase | if test("closing") then "close"
        elif test("opening") then "open" elif test("deposits") then "in"
        elif test("withdrawals") then "out" else empty end),
        value: (.open_today_bal | tonumber? // null), date: .record_date})
      | if length == 0 then [] else [(from_entries) + {date: .[0].date}] end`,
    notes: 'Published around 4 pm ET on the next business day.',
    map: {
      id: '{{date}}',
      title: 'Treasury cash: ${{close|div:1000|fixed:1}}B',
      time: '{{date}}',
      url: 'https://fiscaldata.treasury.gov/datasets/daily-treasury-statement/operating-cash-balance',
      fields: {
        Opening: '${{open|div:1000|fixed:1}}B',
        Deposits: '${{in|div:1000|fixed:1}}B',
        Withdrawals: '${{out|div:1000|fixed:1}}B',
        Closing: '${{close|div:1000|fixed:1}}B',
      },
    },
  },
  {
    id: 'treasury-flows',
    name: 'Treasury Deposits & Withdrawals',
    description:
      'Where the US government’s cash came from and went that day, by category, from the Daily Treasury Statement.',
    homepage:
      'https://fiscaldata.treasury.gov/datasets/daily-treasury-statement/deposits-and-withdrawals-of-operating-cash',
    category: 'Economy',
    region: 'United States',
    request: {
      url: 'https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/dts/deposits_withdrawals_operating_cash',
      params: { filter: 'record_date:eq:{date}', 'page[size]': 500 },
    },
    notes:
      'Published around 4 pm ET on the next business day. Amounts in millions.',
    map: {
      items: 'data',
      where: [
        {
          value: '{{transaction_catg}}',
          notMatches: '^(null|sub-total|total)',
        },
        { value: '{{transaction_today_amt}}', notIn: ['0', 'null'] },
      ],
      id: '{{transaction_type}}-{{src_line_nbr}}',
      title:
        '{{transaction_type|lookup:Deposits=In,Withdrawals=Out}}: {{transaction_catg}} ${{transaction_today_amt|number}}M',
      time: '{{record_date}}',
      fields: {
        Type: '{{transaction_type}}',
        Today: '${{transaction_today_amt|number}}M',
        'Month to date': '${{transaction_mtd_amt|number}}M',
        'Fiscal year to date': '${{transaction_fytd_amt|number}}M',
      },
    },
  },
  {
    id: 'nyfed-rates',
    name: 'Fed Reference Rates',
    description:
      'Overnight benchmark rates published by the New York Fed: EFFR, OBFR, SOFR, BGCR and TGCR.',
    homepage: 'https://www.newyorkfed.org/markets/reference-rates',
    category: 'Economy',
    region: 'United States',
    timezone: 'America/New_York',
    request: {
      url: 'https://markets.newyorkfed.org/api/rates/all/search.json',
      params: { startDate: '{date}', endDate: '{date}' },
    },
    notes: 'Published the next business morning.',
    map: {
      items: 'refRates',
      id: '{{type}}',
      title: '{{type}}: {{percentRate}}%',
      time: '{{effectiveDate}}',
      fields: {
        Volume: '${{volumeInBillions}}B',
        '1st percentile': '{{percentPercentile1}}%',
        '99th percentile': '{{percentPercentile99}}%',
        'Fed target': '{{targetRateFrom}}–{{targetRateTo}}%',
      },
    },
  },
  {
    id: 'bank-changes',
    name: 'Bank Mergers & Changes',
    description:
      'Mergers, new charters, failures, name changes and branch changes at FDIC-insured banks.',
    homepage: 'https://banks.data.fdic.gov/bankfind-suite/oscr',
    category: 'Economy',
    region: 'United States',
    request: {
      url: 'https://api.fdic.gov/banks/history',
      params: {
        filters: 'EFFDATE:["{date}" TO "{date}"]',
        limit: 1000,
      },
    },
    map: {
      items: 'data',
      id: '{{data.ID ?? data.TRANSNUM}}',
      title:
        '{{data.CHANGECODE_DESC}}: {{data.INSTNAME ?? data.ACQ_INSTNAME ?? data.OUT_INSTNAME}}',
      fields: {
        Acquirer: '{{data.ACQ_INSTNAME}}',
        'Acquired bank': '{{data.OUT_INSTNAME}}',
        'Former name': '{{data.FRM_INSTNAME}}',
        Office: '{{data.OFF_PNAME}}',
        Place: '{{data.PCITY|suffix:", "}}{{data.PSTALP}}',
        FDIC: '{{data.CERT|prefix:"Cert "}}',
      },
    },
  },
  {
    id: 'bitcoin-price',
    name: 'Bitcoin Price',
    description: 'Hourly bitcoin–dollar candles from the Kraken exchange.',
    homepage: 'https://docs.kraken.com/api/docs/rest-api/get-ohlc-data',
    category: 'Economy',
    region: 'Global',
    request: {
      url: 'https://api.kraken.com/0/public/OHLC',
      params: { pair: 'XBTUSD', interval: 60, since: '{date:unix}' },
    },
    jq: '[.result.XXBTZUSD[]? | {t: .[0], o: .[1], h: .[2], l: .[3], c: .[4], v: .[6]}]',
    notes: 'Kraken serves the last 30 days only.',
    map: {
      id: '{{t}}',
      title: 'BTC ${{c|number:0}}',
      time: '{{t}}',
      end: '{{t|add:3600}}',
      fields: {
        Open: '${{o|number:0}}',
        High: '${{h|number:0}}',
        Low: '${{l|number:0}}',
        Close: '${{c|number:0}}',
        Volume: '{{v|fixed:2}} BTC',
      },
    },
  },
  {
    id: 'bitcoin-blocks',
    name: 'Bitcoin Blocks',
    description: 'Blocks added to the bitcoin blockchain.',
    homepage: 'https://www.blockchain.com/explorer',
    category: 'Economy',
    region: 'Global',
    request: {
      // The endpoint answers with the blocks of the day *before* the timestamp.
      url: 'https://blockchain.info/blocks/{date+1:ms}?format=json',
    },
    map: {
      id: '{{hash}}',
      title: 'Block {{height|number}}',
      time: '{{time}}',
      url: 'https://mempool.space/block/{{hash}}',
      fields: { Height: '{{height}}', Hash: '{{hash}}' },
    },
  },
  ...SEC_FORMS.map(([id, name, forms, description]): Adapter => ({
    id,
    name,
    description,
    homepage: `https://efts.sec.gov/LATEST/search-index?q=&forms=${forms}`,
    category: 'Economy',
    region: 'United States',
    request: {
      url: 'https://efts.sec.gov/LATEST/search-index',
      params: {
        q: '',
        dateRange: 'custom',
        startdt: '{date}',
        enddt: '{date}',
        forms,
      },
      headers: {
        'user-agent': 'today-in-public-data (https://publicdata.today)',
      },
    },
    notes: 'EDGAR full-text search returns the first 100 filings.',
    map: {
      items: 'hits.hits',
      id: '{{_id}}',
      title: '{{_source.display_names.0|before:"(CIK"|trim}}: {{_source.form}}',
      time: '{{_source.file_date}}',
      url: 'https://www.sec.gov/Archives/edgar/data/{{_source.ciks.0|round}}/{{_source.adsh|replace:-:}}/{{_id|after:":"}}',
      fields: {
        Filers: '{{_source.display_names|join:"; "}}',
        Form: '{{_source.form}}',
        Location: '{{_source.biz_locations|join}}',
        Industry: '{{_source.sics|join}}',
      },
    },
  })),
  {
    id: 'cfpb-complaints',
    name: 'CFPB Consumer Complaints',
    description:
      'Complaints about banks, lenders and credit bureaus received by the Consumer Financial Protection Bureau, counted by product.',
    homepage:
      'https://www.consumerfinance.gov/data-research/consumer-complaints/',
    category: 'Economy',
    region: 'United States',
    timezone: 'America/New_York',
    request: {
      url: 'https://www.consumerfinance.gov/data-research/consumer-complaints/search/api/v1/',
      params: {
        date_received_min: '{date}',
        date_received_max: '{date+1}',
        size: 0,
      },
    },
    jq: '.aggregations.product.product.buckets | map({product: .key, n: .doc_count, kinds: [."sub_product.raw".buckets[] | "\\(.key) (\\(.doc_count))"]})',
    notes:
      'Complaints are published once the company responds or after 15 days, so recent days fill in over time.',
    map: {
      id: '{{product}}',
      title: '{{product}}',
      body: '{{n|number}} complaints',
      fields: {
        Complaints: '{{n|number}}',
        Kinds: '{{kinds|join:", "}}',
      },
    },
  },
  {
    id: 'us-power-generation',
    name: 'US Electricity Generation',
    description:
      'How the Lower 48 states made their electricity on the day, by fuel, from the EIA grid monitor.',
    homepage: 'https://www.eia.gov/electricity/gridmonitor/',
    category: 'Economy',
    region: 'United States',
    timezone: 'America/New_York',
    request: {
      url: 'https://api.eia.gov/v2/electricity/rto/daily-fuel-type-data/data/',
      params: {
        api_key: '{secret:EIA_API_KEY|DEMO_KEY}',
        frequency: 'daily',
        'data[0]': 'value',
        'facets[respondent][]': 'US48',
        'facets[timezone][]': 'Eastern',
        start: '{date}',
        end: '{date}',
      },
    },
    key: {
      env: 'EIA_API_KEY',
      signup: 'https://www.eia.gov/opendata/register.php',
    },
    jq: '.response.data | (map(.value | tonumber) | add) as $t | if length == 0 then [] else [reduce .[] as $r ({total: ($t / 1000 | round)}; .[$r.fueltype] = "\\(($r.value | tonumber) / 1000 | round) GWh (\\(($r.value | tonumber) * 100 / $t | round)%)")] end',
    notes: 'The grid monitor publishes a day or two later.',
    map: {
      id: 'us48',
      title: 'Lower 48 generated {{total|number}} GWh',
      fields: {
        'Natural gas': '{{NG}}',
        Nuclear: '{{NUC}}',
        Coal: '{{COL}}',
        Wind: '{{WND}}',
        Solar: '{{SUN}}',
        Hydro: '{{WAT}}',
        Petroleum: '{{OIL}}',
        Other: '{{OTH}}',
      },
    },
  },
  ...CRYPTO_PAIRS.map(([pair, symbol, name]): Adapter => ({
    id: `${name.toLowerCase()}-price`,
    name: `${name} Price`,
    description: `Hourly ${name.toLowerCase()}–dollar candles from the Kraken exchange.`,
    homepage: 'https://docs.kraken.com/api/docs/rest-api/get-ohlc-data',
    category: 'Economy',
    region: 'Global',
    request: {
      url: 'https://api.kraken.com/0/public/OHLC',
      params: { pair, interval: 60, since: '{date:unix}' },
    },
    jq: '[.result | to_entries[] | select(.key != "last") | .value[] | {t: .[0], o: .[1], h: .[2], l: .[3], c: .[4], v: .[6]}]',
    notes: 'Kraken serves the last 30 days only.',
    map: {
      id: '{{t}}',
      title: `${symbol} \${{c|number:4}}`,
      time: '{{t}}',
      end: '{{t|add:3600}}',
      fields: {
        Open: '${{o|number:4}}',
        High: '${{h|number:4}}',
        Low: '${{l|number:4}}',
        Close: '${{c|number:4}}',
        Volume: `{{v|number:0}} ${symbol}`,
      },
    },
  })),
  {
    id: 'bank-of-canada-rates',
    name: 'Bank of Canada Exchange Rates',
    description:
      'Daily Canadian-dollar exchange rates published by the Bank of Canada.',
    homepage:
      'https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/',
    category: 'Economy',
    region: 'Canada',
    timezone: 'America/Toronto',
    request: {
      url: 'https://www.bankofcanada.ca/valet/observations/group/FX_RATES_DAILY/json',
      params: { start_date: '{date}', end_date: '{date}' },
    },
    notes: 'Published on Canadian business days.',
    map: {
      items: 'observations',
      id: '{{d}}',
      title: 'USD/CAD {{FXUSDCAD.v}}',
      time: '{{d}}',
      fields: {
        'US dollar': '{{FXUSDCAD.v}}',
        Euro: '{{FXEURCAD.v}}',
        'British pound': '{{FXGBPCAD.v}}',
        'Japanese yen': '{{FXJPYCAD.v}}',
        'Chinese yuan': '{{FXCNYCAD.v}}',
        'Mexican peso': '{{FXMXNCAD.v}}',
        'Australian dollar': '{{FXAUDCAD.v}}',
        'Swiss franc': '{{FXCHFCAD.v}}',
        'Indian rupee': '{{FXINRCAD.v}}',
      },
    },
  },
]
