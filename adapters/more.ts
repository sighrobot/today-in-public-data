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
]
