import type { Adapter } from '@/lib/adapter/types'
import { socrata } from './socrata'

const DATA_GOV_KEY = {
  env: 'DATA_GOV_API_KEY',
  signup: 'https://api.data.gov/signup/',
}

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
]
