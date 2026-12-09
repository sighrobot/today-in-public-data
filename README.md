# Today in Public Data

**What's happening in public data on any day: past, present or future.**

See it live: [publicdata.today](https://publicdata.today/)

Today in Public Data is a collection of **adapters**, one per public data source. Each adapter turns that day's records from the source into calendar events. Pick a day and a few sources, then read them side by side on a timeline, in a list or on a map.

## Adapters

An adapter is plain JSON: no code, no functions. That means it can be stored, shared, served from [`/api/adapters`](https://publicdata.today/api/adapters) and pasted into the app (**Add your own source**). An adapter has three parts:

1. **`request`**: where to fetch from. Date variables fill in the day.
2. **`jq`** (optional): a jq filter that reshapes the response first. It runs through [jqp](https://github.com/sighrobot/jqp).
3. **`map`**: item templates that pick each event's title, time, link and details out of the response.

```json
{
  "id": "usgs-earthquakes",
  "name": "USGS Earthquakes",
  "description": "Every earthquake in the USGS ComCat catalog, worldwide.",
  "homepage": "https://earthquake.usgs.gov/fdsnws/event/1/",
  "category": "Earth & Space",
  "region": "Global",
  "request": {
    "url": "https://earthquake.usgs.gov/fdsnws/event/1/query",
    "params": {
      "format": "geojson",
      "starttime": "{date}",
      "endtime": "{date+1}"
    }
  },
  "map": {
    "items": "features",
    "id": "{{id}}",
    "title": "{{properties.title}}",
    "time": "{{properties.time}}",
    "url": "{{properties.url}}",
    "fields": {
      "Magnitude": "{{properties.mag|fixed:1}} {{properties.magType}}",
      "Depth": "{{geometry.coordinates.2|fixed:1|suffix:\" km\"}}"
    },
    "lat": "{{geometry.coordinates.1}}",
    "lon": "{{geometry.coordinates.0}}"
  }
}
```

The full schema, with comments, is in [`lib/adapter/types.ts`](lib/adapter/types.ts).

### Date variables (single braces)

Date variables work in `request.url`, `request.params` and `map.items`. The day is read in the adapter's `timezone` (default UTC).

| Variable                                 | Result for 2026-12-08                                                                        |
| ---------------------------------------- | -------------------------------------------------------------------------------------------- |
| `{date}`                                 | `2026-12-08`                                                                                 |
| `{date+1}`, `{date-7}`                   | `2026-12-09`, `2026-12-01`                                                                   |
| `{date:YYYYMMDD}`, `{date:MMMM D}`       | `20261208`, `December 8`                                                                     |
| `{date:unix}`, `{date:ms}`, `{date:iso}` | midnight in the adapter's timezone, as epoch seconds, epoch milliseconds or an ISO timestamp |
| `{secret:NAME\|DEFAULT}`                 | a server-side environment variable, with an optional fallback (built-in adapters only)       |

Format tokens: `YYYY YY MMMM MMM MM M DD D`.

### Item templates (double braces)

Item templates work in every `map` field.

- `{{properties.title}}`: a path into the item. `a.0.b` and `a[0].b` mean the same thing.
- `$` is the item itself, `^` is the whole response and `@date` is the requested day.
- A template that is exactly one placeholder returns the raw value, so numbers stay numbers and arrays stay arrays. Anything else becomes a string.
- `{{a ?? b ?? c}}` takes the first alternative that isn't empty. Filters apply to each alternative separately: `{{a|caps ?? b|caps}}`.
- `{{value|filter:arg:arg}}` runs filters from left to right. Quote any argument that contains spaces or colons: `{{x|replace:_:" "}}`.

| Filters |                                                                                                                                                                                                                                                  |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Numbers | `number[:digits]` `round` `fixed:digits` `mul:x` `div:x` `add:x` `abs`                                                                                                                                                                           |
| Text    | `upper` `lower` `title` `caps` (title-case only when ALL CAPS) `capitalize` `trim` `text` (strip HTML, collapse whitespace) `truncate:n` `slice:start:end` `pad:width` `replace:from:to` `before:sep` `after:sep` `prefix:p` `suffix:s` `encode` |
| Values  | `default:x` `yesno[:yes:no]` `lookup:key=label,key=label` (also maps arrays) `json`                                                                                                                                                              |
| Lists   | `join[:sep]` `pluck:key` `first` `last` `count`                                                                                                                                                                                                  |

`map.where` keeps only the items that pass every condition: `{ "value": "{{status}}", "equals" | "in" | "notIn" | "matches" | "notMatches" | "exists": … }`.

`map.time` accepts:

- epoch seconds or milliseconds
- ISO 8601 with or without an offset (without one, the time is read in the adapter's timezone)
- `YYYY-MM-DD` or `YYYYMMDD`, which make an all-day event
- a few other common formats

By default, events outside the requested day are dropped. Set `"window": "none"` to keep everything the source returns, for example in "on this day" feeds.

### When to use jq

Most sources only need `request` and `map`. Add `jq` when the response needs reshaping that a mapping can't do, for example:

- zipping a column list with rows of values
- grouping or deduplicating records
- merging several URLs (`request.url` may be a list when `jq` is set)
- computing values

The requested day is available to the filter as `$date`. An adapter with `jq` is fetched through jqp (`JQP_URL`, by default `https://jqp.vercel.app/api/v0`), so its definition stays serializable.

Custom adapters that you add in the app are validated, saved in your browser only and always run through jqp. They may not use secrets.

## How it runs

- `GET /api/events/:id?date=YYYY-MM-DD` runs one adapter for one day.
  - It fetches the source directly when there is no `jq`, and through jqp when there is.
  - Responses are cached on the CDN: for a day when the date is more than a week old, otherwise for ten minutes.
  - Identical requests in flight are shared.
- `GET /api/adapters` and `GET /api/adapters/:id` serve the definitions.
- The app loads each source on its own and caches it per day. It also prefetches the neighbouring days when you hover the arrows.
- The map shows every event that has coordinates. Its basemap is [OpenFreeMap](https://openfreemap.org/)'s free Positron style, loaded only when you open the map. If the basemap can't load, the points are drawn on a plain background.
- The app keeps its state in the URL (`?date=2026-12-08&s=usgs-earthquakes,federal-register&view=map`) and remembers your sources between visits.

Keyboard shortcuts:

| Key       | Action                                 |
| --------- | -------------------------------------- |
| `←` / `→` | previous / next day                    |
| `t`       | today                                  |
| `v`       | switch between timeline, list and map  |
| `/`       | filter events                          |
| `+` / `-` | zoom the timeline                      |
| `j` / `k` | next / previous event in the inspector |
| `Esc`     | close                                  |

## Development

```sh
npm install
cp .env.example .env.local   # optional
npm run dev                  # http://localhost:3000
```

| Script                                                                        |                                                                    |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `npm test`                                                                    | engine and registry tests                                          |
| `npm run typecheck`                                                           | TypeScript                                                         |
| `npm run check-adapters -- [ids…] [--date YYYY-MM-DD] [--show N] [--via-jqp]` | run adapters against the live sources and print counts and samples |
| `npm run export-adapters -- [file] [--markdown]`                              | print every adapter as JSON, or this README's table                |
| `npx tsx scripts/probe.ts '<url>' '<jq>'`                                     | try a jq filter on a URL through jqp                               |

Environment variables (all optional):

| Variable                |                                                                                                                                                     |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATA_GOV_API_KEY`      | an [api.data.gov key](https://api.data.gov/signup/) for adapters that use one. Without it they fall back to `DEMO_KEY`, which has a low rate limit. |
| `JQP_URL`               | where jq filters run                                                                                                                                |
| `TIPD_ALWAYS_VIA_JQP=1` | send every request through jqp, for networks that can reach jqp but not the sources                                                                 |

### Adding a source

1. Find an API that can filter by date, or that is small enough to filter afterwards.
2. Add an adapter to the matching file in [`adapters/`](adapters/). Socrata portals have a helper in `adapters/socrata.ts`.
3. Run `npm run check-adapters -- your-id --date <a day with data>` and `npm test`.

## Sources

| Source                                                                                                                                                           | Category           | Region                     | Notes                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | -------------------------- | ----------------------- |
| [USGS Earthquakes](https://earthquake.usgs.gov/fdsnws/event/1/) `usgs-earthquakes`                                                                               | Earth & Space      | Global                     |                         |
| [EMSC Earthquakes](https://www.seismicportal.eu/fdsn-wsevent.html) `emsc-earthquakes`                                                                            | Earth & Space      | Global                     |                         |
| [Asteroid Close Approaches](https://ssd-api.jpl.nasa.gov/doc/cad.html) `jpl-close-approaches`                                                                    | Earth & Space      | Space                      |                         |
| [Fireballs](https://ssd-api.jpl.nasa.gov/doc/fireball.html) `jpl-fireballs`                                                                                      | Earth & Space      | Global                     | jq                      |
| [NASA Natural Events (EONET)](https://eonet.gsfc.nasa.gov/) `nasa-eonet`                                                                                         | Earth & Space      | Global                     | jq                      |
| [Rocket Launches](https://thespacedevs.com/llapi) `rocket-launches`                                                                                              | Earth & Space      | Global                     |                         |
| [Moon Phases](https://aa.usno.navy.mil/data/api) `moon-phases`                                                                                                   | Earth & Space      | Global                     |                         |
| [Sunrise, Sunset & Moon (NYC)](https://aa.usno.navy.mil/data/api) `sun-moon-nyc`                                                                                 | Earth & Space      | New York City              | jq                      |
| [Tides at The Battery (NYC)](https://tidesandcurrents.noaa.gov/noaatidepredictions.html?id=8518750) `nyc-tides`                                                  | Earth & Space      | New York City              |                         |
| [Severe Storm Reports](https://www.spc.noaa.gov/climo/reports/) `spc-storm-reports`                                                                              | Earth & Space      | United States              | jq                      |
| [iNaturalist Observations](https://www.inaturalist.org/observations) `inaturalist`                                                                               | Earth & Space      | Global                     |                         |
| [National Weather Service Alerts](https://www.weather.gov/documentation/services-web-api) `nws-alerts`                                                           | Earth & Space      | United States              |                         |
| [Historic Earthquakes on This Day](https://www.ngdc.noaa.gov/hazel/view/hazards/earthquake/search) `historic-earthquakes`                                        | Earth & Space      | Global                     |                         |
| [Historic Tsunamis on This Day](https://www.ngdc.noaa.gov/hazel/view/hazards/tsunami/event-search) `historic-tsunamis`                                           | Earth & Space      | Global                     |                         |
| [Spaceflight News](https://spaceflightnewsapi.net/) `spaceflight-news`                                                                                           | Earth & Space      | Global                     |                         |
| [Earth from DSCOVR (EPIC)](https://epic.gsfc.nasa.gov/) `nasa-epic`                                                                                              | Earth & Space      | Global                     |                         |
| [US Wildfires](https://data-nifc.opendata.arcgis.com/datasets/nifc::wfigs-incident-locations-current) `wildfires`                                                | Earth & Space      | United States              |                         |
| [Biodiversity Observations (GBIF)](https://www.gbif.org/occurrence/search) `gbif-observations`                                                                   | Earth & Space      | Global                     |                         |
| [Weather in World Cities](https://open-meteo.com/) `world-weather`                                                                                               | Earth & Space      | Global                     | jq                      |
| [Hourly Weather (NYC)](https://open-meteo.com/) `nyc-weather`                                                                                                    | Earth & Space      | New York City              | jq                      |
| [Air Quality in World Cities](https://open-meteo.com/en/docs/air-quality-api) `world-air-quality`                                                                | Earth & Space      | Global                     | jq                      |
| [Solar Flares](https://www.swpc.noaa.gov/products/goes-x-ray-flux) `solar-flares`                                                                                | Earth & Space      | Space                      |                         |
| [Italian Earthquakes](https://terremoti.ingv.it/) `ingv-earthquakes`                                                                                             | Earth & Space      | Italy                      |                         |
| [England Flood Warnings](https://check-for-flooding.service.gov.uk/) `uk-flood-warnings`                                                                         | Earth & Space      | United Kingdom             |                         |
| [Coronal Mass Ejections](https://kauai.ccmc.gsfc.nasa.gov/DONKI/) `coronal-mass-ejections`                                                                       | Earth & Space      | Space                      | key: `DATA_GOV_API_KEY` |
| [Geomagnetic Storms](https://kauai.ccmc.gsfc.nasa.gov/DONKI/) `geomagnetic-storms`                                                                               | Earth & Space      | Space                      | key: `DATA_GOV_API_KEY` |
| [Interplanetary Shocks](https://kauai.ccmc.gsfc.nasa.gov/DONKI/) `interplanetary-shocks`                                                                         | Earth & Space      | Space                      | key: `DATA_GOV_API_KEY` |
| [Solar Energetic Particle Events](https://kauai.ccmc.gsfc.nasa.gov/DONKI/) `solar-energetic-particles`                                                           | Earth & Space      | Space                      | key: `DATA_GOV_API_KEY` |
| [Solar Wind High-Speed Streams](https://kauai.ccmc.gsfc.nasa.gov/DONKI/) `high-speed-streams`                                                                    | Earth & Space      | Space                      | key: `DATA_GOV_API_KEY` |
| [Radiation Belt Enhancements](https://kauai.ccmc.gsfc.nasa.gov/DONKI/) `radiation-belt-enhancements`                                                             | Earth & Space      | Space                      | key: `DATA_GOV_API_KEY` |
| [Space Weather Notifications](https://kauai.ccmc.gsfc.nasa.gov/DONKI/) `space-weather-notifications`                                                             | Earth & Space      | Space                      | key: `DATA_GOV_API_KEY` |
| [bioRxiv Preprints](https://api.biorxiv.org/) `biorxiv`                                                                                                          | Science & Research | Global                     | jq                      |
| [medRxiv Preprints](https://api.biorxiv.org/) `medrxiv`                                                                                                          | Science & Research | Global                     | jq                      |
| [New CVEs](https://nvd.nist.gov/developers/vulnerabilities) `nvd-cves`                                                                                           | Science & Research | Global                     |                         |
| [Known Exploited Vulnerabilities](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) `cisa-kev`                                                       | Science & Research | Global                     | jq                      |
| [GitHub Security Advisories](https://github.com/advisories) `github-advisories`                                                                                  | Science & Research | Global                     |                         |
| [Federal Register](https://www.federalregister.gov/developers/documentation/api/v1) `federal-register`                                                           | Government & Law   | United States              |                         |
| [Presidential Documents](https://www.federalregister.gov/presidential-documents) `presidential-documents`                                                        | Government & Law   | United States              |                         |
| [Executive Orders](https://www.federalregister.gov/presidential-documents/executive-orders) `executive-orders`                                                   | Government & Law   | United States              |                         |
| [Final Rules](https://www.federalregister.gov/documents/search?conditions%5Btype%5D%5B%5D=RULE) `final-rules`                                                    | Government & Law   | United States              |                         |
| [Proposed Rules](https://www.federalregister.gov/documents/search?conditions%5Btype%5D%5B%5D=PRORULE) `proposed-rules`                                           | Government & Law   | United States              |                         |
| [Federal Register: EPA](https://www.federalregister.gov/agencies/environmental-protection-agency) `federal-register-epa`                                         | Government & Law   | United States              |                         |
| [Federal Register: FDA](https://www.federalregister.gov/agencies/food-and-drug-administration) `federal-register-fda`                                            | Government & Law   | United States              |                         |
| [Federal Register: FAA](https://www.federalregister.gov/agencies/federal-aviation-administration) `federal-register-faa`                                         | Government & Law   | United States              |                         |
| [Federal Register: SEC](https://www.federalregister.gov/agencies/securities-and-exchange-commission) `federal-register-sec`                                      | Government & Law   | United States              |                         |
| [Federal Register: FCC](https://www.federalregister.gov/agencies/federal-communications-commission) `federal-register-fcc`                                       | Government & Law   | United States              |                         |
| [Federal Register: DOE](https://www.federalregister.gov/agencies/energy-department) `federal-register-doe`                                                       | Government & Law   | United States              |                         |
| [Federal Register: DOD](https://www.federalregister.gov/agencies/defense-department) `federal-register-dod`                                                      | Government & Law   | United States              |                         |
| [Federal Register: DHS](https://www.federalregister.gov/agencies/homeland-security-department) `federal-register-dhs`                                            | Government & Law   | United States              |                         |
| [Federal Register: DOI](https://www.federalregister.gov/agencies/interior-department) `federal-register-doi`                                                     | Government & Law   | United States              |                         |
| [Federal Register: USDA](https://www.federalregister.gov/agencies/agriculture-department) `federal-register-usda`                                                | Government & Law   | United States              |                         |
| [Federal Register: DOC](https://www.federalregister.gov/agencies/commerce-department) `federal-register-doc`                                                     | Government & Law   | United States              |                         |
| [Federal Register: Treasury](https://www.federalregister.gov/agencies/treasury-department) `federal-register-treasury`                                           | Government & Law   | United States              |                         |
| [Federal Register: HHS](https://www.federalregister.gov/agencies/health-and-human-services-department) `federal-register-hhs`                                    | Government & Law   | United States              |                         |
| [Federal Register: DOT](https://www.federalregister.gov/agencies/transportation-department) `federal-register-dot`                                               | Government & Law   | United States              |                         |
| [Federal Register: DOL](https://www.federalregister.gov/agencies/labor-department) `federal-register-dol`                                                        | Government & Law   | United States              |                         |
| [Federal Register: ED](https://www.federalregister.gov/agencies/education-department) `federal-register-ed`                                                      | Government & Law   | United States              |                         |
| [Federal Register: DOJ](https://www.federalregister.gov/agencies/justice-department) `federal-register-doj`                                                      | Government & Law   | United States              |                         |
| [Federal Register: State](https://www.federalregister.gov/agencies/state-department) `federal-register-state`                                                    | Government & Law   | United States              |                         |
| [Federal Register: IRS](https://www.federalregister.gov/agencies/internal-revenue-service) `federal-register-irs`                                                | Government & Law   | United States              |                         |
| [Federal Register: CMS](https://www.federalregister.gov/agencies/centers-for-medicare-medicaid-services) `federal-register-cms`                                  | Government & Law   | United States              |                         |
| [Federal Register: FWS](https://www.federalregister.gov/agencies/fish-and-wildlife-service) `federal-register-fws`                                               | Government & Law   | United States              |                         |
| [Federal Register: NOAA](https://www.federalregister.gov/agencies/national-oceanic-and-atmospheric-administration) `federal-register-noaa`                       | Government & Law   | United States              |                         |
| [Federal Register: NRC](https://www.federalregister.gov/agencies/nuclear-regulatory-commission) `federal-register-nrc`                                           | Government & Law   | United States              |                         |
| [Federal Register: FERC](https://www.federalregister.gov/agencies/federal-energy-regulatory-commission) `federal-register-ferc`                                  | Government & Law   | United States              |                         |
| [Federal Register: CFPB](https://www.federalregister.gov/agencies/consumer-financial-protection-bureau) `federal-register-cfpb`                                  | Government & Law   | United States              |                         |
| [Federal Register: Fed](https://www.federalregister.gov/agencies/federal-reserve-system) `federal-register-fed`                                                  | Government & Law   | United States              |                         |
| [Federal Register: USCG](https://www.federalregister.gov/agencies/coast-guard) `federal-register-uscg`                                                           | Government & Law   | United States              |                         |
| [FEMA Disaster Declarations](https://www.fema.gov/about/openfema/data-sets) `fema-declarations`                                                                  | Government & Law   | United States              | jq                      |
| [FEC Filings](https://api.open.fec.gov/developers/) `fec-filings`                                                                                                | Government & Law   | United States              | key: `DATA_GOV_API_KEY` |
| [UK House of Commons Votes](https://commonsvotes-api.parliament.uk/swagger/ui/index) `uk-commons-divisions`                                                      | Government & Law   | United Kingdom             |                         |
| [UK Parliament Written Questions](https://questions-statements.parliament.uk/) `uk-written-questions`                                                            | Government & Law   | United Kingdom             |                         |
| [Federal Register Public Inspection](https://www.federalregister.gov/public-inspection/current) `federal-register-public-inspection`                             | Government & Law   | United States              |                         |
| [Regulations.gov Documents](https://open.gsa.gov/api/regulationsgov/) `regulations-gov`                                                                          | Government & Law   | United States              | key: `DATA_GOV_API_KEY` |
| [FCC Filings](https://www.fcc.gov/ecfs/) `fcc-ecfs`                                                                                                              | Government & Law   | United States              | key: `DATA_GOV_API_KEY` |
| [GOV.UK Publications](https://www.gov.uk/search/all) `gov-uk-publications`                                                                                       | Government & Law   | United Kingdom             |                         |
| [UK House of Lords Votes](https://lordsvotes-api.parliament.uk/index.html) `uk-lords-divisions`                                                                  | Government & Law   | United Kingdom             |                         |
| [Rules Taking Effect](https://www.federalregister.gov/developers/documentation/api/v1) `federal-register-effective`                                              | Government & Law   | United States              |                         |
| [Comment Periods Closing](https://www.federalregister.gov/developers/documentation/api/v1) `federal-register-comments-closing`                                   | Government & Law   | United States              |                         |
| [UK Written Ministerial Statements](https://questions-statements.parliament.uk/written-statements) `uk-written-statements`                                       | Government & Law   | United Kingdom             |                         |
| [Congress: Bill Activity](https://www.congress.gov/) `congress-bills`                                                                                            | Government & Law   | United States              | key: `DATA_GOV_API_KEY` |
| [Congress: Nominations](https://www.congress.gov/nominations) `congress-nominations`                                                                             | Government & Law   | United States              | key: `DATA_GOV_API_KEY` |
| [UK Early Day Motions](https://edm.parliament.uk/) `uk-early-day-motions`                                                                                        | Government & Law   | United Kingdom             |                         |
| [UK Parliament Bills](https://bills.parliament.uk/) `uk-bills`                                                                                                   | Government & Law   | United Kingdom             |                         |
| [UK Parliament Petitions](https://petition.parliament.uk/) `uk-petitions`                                                                                        | Government & Law   | United Kingdom             |                         |
| [Seattle Public Meetings](https://seattle.legistar.com/Calendar.aspx) `seattle-meetings`                                                                         | Government & Law   | Seattle                    |                         |
| [Oakland Public Meetings](https://oakland.legistar.com/Calendar.aspx) `oakland-meetings`                                                                         | Government & Law   | Oakland                    |                         |
| [San Jose Public Meetings](https://sanjose.legistar.com/Calendar.aspx) `sanjose-meetings`                                                                        | Government & Law   | San Jose                   |                         |
| [King County Public Meetings](https://kingcounty.legistar.com/Calendar.aspx) `kingcounty-meetings`                                                               | Government & Law   | King County, WA            |                         |
| [Boston Public Meetings](https://boston.legistar.com/Calendar.aspx) `boston-meetings`                                                                            | Government & Law   | Boston                     |                         |
| [Pittsburgh Public Meetings](https://pittsburgh.legistar.com/Calendar.aspx) `pittsburgh-meetings`                                                                | Government & Law   | Pittsburgh                 |                         |
| [Milwaukee Public Meetings](https://milwaukee.legistar.com/Calendar.aspx) `milwaukee-meetings`                                                                   | Government & Law   | Milwaukee                  |                         |
| [Cook County Public Meetings](https://cook-county.legistar.com/Calendar.aspx) `cook-county-meetings`                                                             | Government & Law   | Cook County, IL            |                         |
| [Denver Public Meetings](https://denver.legistar.com/Calendar.aspx) `denver-meetings`                                                                            | Government & Law   | Denver                     |                         |
| [Phoenix Public Meetings](https://phoenix.legistar.com/Calendar.aspx) `phoenix-meetings`                                                                         | Government & Law   | Phoenix                    |                         |
| [Mesa Public Meetings](https://mesa.legistar.com/Calendar.aspx) `mesa-meetings`                                                                                  | Government & Law   | Mesa, AZ                   |                         |
| [Albuquerque Public Meetings](https://cabq.legistar.com/Calendar.aspx) `cabq-meetings`                                                                           | Government & Law   | Albuquerque                |                         |
| [Los Angeles County Public Meetings](https://lacounty.legistar.com/Calendar.aspx) `lacounty-meetings`                                                            | Government & Law   | Los Angeles County         |                         |
| [Fresno Public Meetings](https://fresno.legistar.com/Calendar.aspx) `fresno-meetings`                                                                            | Government & Law   | Fresno                     |                         |
| [Alameda Public Meetings](https://alameda.legistar.com/Calendar.aspx) `alameda-meetings`                                                                         | Government & Law   | Alameda, CA                |                         |
| [Santa Clara Public Meetings](https://santaclara.legistar.com/Calendar.aspx) `santaclara-meetings`                                                               | Government & Law   | Santa Clara, CA            |                         |
| [San Mateo County Public Meetings](https://sanmateocounty.legistar.com/Calendar.aspx) `sanmateocounty-meetings`                                                  | Government & Law   | San Mateo County, CA       |                         |
| [Clark County Public Meetings](https://clark.legistar.com/Calendar.aspx) `clark-meetings`                                                                        | Government & Law   | Clark County, NV           |                         |
| [Kansas City Public Meetings](https://kansascity.legistar.com/Calendar.aspx) `kansascity-meetings`                                                               | Government & Law   | Kansas City                |                         |
| [Saint Paul Public Meetings](https://stpaul.legistar.com/Calendar.aspx) `stpaul-meetings`                                                                        | Government & Law   | Saint Paul                 |                         |
| [Nashville Public Meetings](https://nashville.legistar.com/Calendar.aspx) `nashville-meetings`                                                                   | Government & Law   | Nashville                  |                         |
| [Baltimore Public Meetings](https://baltimore.legistar.com/Calendar.aspx) `baltimore-meetings`                                                                   | Government & Law   | Baltimore                  |                         |
| [Richmond Public Meetings](https://richmondva.legistar.com/Calendar.aspx) `richmondva-meetings`                                                                  | Government & Law   | Richmond, VA               |                         |
| [Charlotte Public Meetings](https://charlottenc.legistar.com/Calendar.aspx) `charlottenc-meetings`                                                               | Government & Law   | Charlotte                  |                         |
| [Sacramento Public Meetings](https://sacramento.legistar.com/Calendar.aspx) `sacramento-meetings`                                                                | Government & Law   | Sacramento                 |                         |
| [Columbus Public Meetings](https://columbus.legistar.com/Calendar.aspx) `columbus-meetings`                                                                      | Government & Law   | Columbus, OH               |                         |
| [Austin Public Meetings](https://austintexas.legistar.com/Calendar.aspx) `austintexas-meetings`                                                                  | Government & Law   | Austin                     |                         |
| [Plano Public Meetings](https://plano.legistar.com/Calendar.aspx) `plano-meetings`                                                                               | Government & Law   | Plano, TX                  |                         |
| [McKinney Public Meetings](https://mckinney.legistar.com/Calendar.aspx) `mckinney-meetings`                                                                      | Government & Law   | McKinney, TX               |                         |
| [Madison Public Meetings](https://madison.legistar.com/Calendar.aspx) `madison-meetings`                                                                         | Government & Law   | Madison, WI                |                         |
| [Pima County Public Meetings](https://pima.legistar.com/Calendar.aspx) `pima-meetings`                                                                           | Government & Law   | Pima County, AZ            |                         |
| [Bellevue Public Meetings](https://bellevue.legistar.com/Calendar.aspx) `bellevue-meetings`                                                                      | Government & Law   | Bellevue, WA               |                         |
| [Snohomish County Public Meetings](https://snohomish.legistar.com/Calendar.aspx) `snohomish-meetings`                                                            | Government & Law   | Snohomish County, WA       |                         |
| [Cupertino Public Meetings](https://cupertino.legistar.com/Calendar.aspx) `cupertino-meetings`                                                                   | Government & Law   | Cupertino, CA              |                         |
| [Mountain View Public Meetings](https://mountainview.legistar.com/Calendar.aspx) `mountainview-meetings`                                                         | Government & Law   | Mountain View, CA          |                         |
| [Sunnyvale Public Meetings](https://sunnyvaleca.legistar.com/Calendar.aspx) `sunnyvaleca-meetings`                                                               | Government & Law   | Sunnyvale, CA              |                         |
| [Hayward Public Meetings](https://hayward.legistar.com/Calendar.aspx) `hayward-meetings`                                                                         | Government & Law   | Hayward, CA                |                         |
| [Solano County Public Meetings](https://solano.legistar.com/Calendar.aspx) `solano-meetings`                                                                     | Government & Law   | Solano County, CA          |                         |
| [Riverside Public Meetings](https://riversideca.legistar.com/Calendar.aspx) `riversideca-meetings`                                                               | Government & Law   | Riverside, CA              |                         |
| [San Bernardino County Public Meetings](https://sanbernardino.legistar.com/Calendar.aspx) `sanbernardino-meetings`                                               | Government & Law   | San Bernardino County, CA  |                         |
| [Santa Barbara County Public Meetings](https://santabarbara.legistar.com/Calendar.aspx) `santabarbara-meetings`                                                  | Government & Law   | Santa Barbara County, CA   |                         |
| [Toledo Public Meetings](https://toledo.legistar.com/Calendar.aspx) `toledo-meetings`                                                                            | Government & Law   | Toledo                     |                         |
| [Newark Public Meetings](https://newark.legistar.com/Calendar.aspx) `newark-meetings`                                                                            | Government & Law   | Newark, NJ                 |                         |
| [Alexandria Public Meetings](https://alexandria.legistar.com/Calendar.aspx) `alexandria-meetings`                                                                | Government & Law   | Alexandria, VA             |                         |
| [Prince George’s County Public Meetings](https://princegeorgescountymd.legistar.com/Calendar.aspx) `princegeorgescountymd-meetings`                              | Government & Law   | Prince George’s County, MD |                         |
| [Mecklenburg County Public Meetings](https://mecklenburg.legistar.com/Calendar.aspx) `mecklenburg-meetings`                                                      | Government & Law   | Mecklenburg County, NC     |                         |
| [Wake County Public Meetings](https://wake.legistar.com/Calendar.aspx) `wake-meetings`                                                                           | Government & Law   | Wake County, NC            |                         |
| [Broward County Public Meetings](https://broward.legistar.com/Calendar.aspx) `broward-meetings`                                                                  | Government & Law   | Broward County, FL         |                         |
| [Fort Lauderdale Public Meetings](https://fortlauderdale.legistar.com/Calendar.aspx) `fortlauderdale-meetings`                                                   | Government & Law   | Fort Lauderdale            |                         |
| [Hillsborough County Public Meetings](https://hillsboroughcounty.legistar.com/Calendar.aspx) `hillsboroughcounty-meetings`                                       | Government & Law   | Hillsborough County, FL    |                         |
| [FDA Food Recalls](https://open.fda.gov/apis/food/enforcement/) `fda-food-recalls`                                                                               | Health & Safety    | United States              |                         |
| [FDA Drug Recalls](https://open.fda.gov/apis/drug/enforcement/) `fda-drug-recalls`                                                                               | Health & Safety    | United States              |                         |
| [FDA Medical Device Recalls](https://open.fda.gov/apis/device/recall/) `fda-device-recalls`                                                                      | Health & Safety    | United States              |                         |
| [New Clinical Trials](https://clinicaltrials.gov/data-api/api) `clinical-trials`                                                                                 | Science & Research | Global                     |                         |
| [Consumer Product Recalls](https://www.cpsc.gov/Recalls) `cpsc-recalls`                                                                                          | Health & Safety    | United States              |                         |
| [Vehicle Recalls](https://www.nhtsa.gov/recalls) `nhtsa-recalls`                                                                                                 | Health & Safety    | United States              |                         |
| [WHO Disease Outbreak News](https://www.who.int/emergencies/disease-outbreak-news) `who-outbreak-news`                                                           | Health & Safety    | Global                     |                         |
| [FDA Device Clearances (510k)](https://open.fda.gov/apis/device/510k/) `fda-510k`                                                                                | Health & Safety    | United States              |                         |
| [FDA Device Approvals (PMA)](https://open.fda.gov/apis/device/pma/) `fda-pma`                                                                                    | Health & Safety    | United States              |                         |
| [FDA Drug Approvals](https://open.fda.gov/apis/drug/drugsfda/) `fda-drug-approvals`                                                                              | Health & Safety    | United States              |                         |
| [UK Food Alerts](https://www.food.gov.uk/news-alerts/search/alerts) `uk-food-alerts`                                                                             | Health & Safety    | United Kingdom             |                         |
| [NYC Motor Vehicle Collisions](https://data.cityofnewyork.us/d/h9gi-nx95) `nyc-collisions`                                                                       | Health & Safety    | New York City              |                         |
| [NYPD Shooting Incidents](https://data.cityofnewyork.us/d/5ucz-vwe8) `nyc-shootings`                                                                             | Health & Safety    | New York City              |                         |
| [NYC Restaurant Inspections](https://data.cityofnewyork.us/d/43nn-pn8j) `nyc-restaurant-inspections`                                                             | Health & Safety    | New York City              |                         |
| [Chicago Crimes](https://data.cityofchicago.org/d/ijzp-q8t2) `chicago-crimes`                                                                                    | Health & Safety    | Chicago                    |                         |
| [San Francisco Police Incidents](https://data.sfgov.org/d/wg3w-h783) `sf-police-incidents`                                                                       | Health & Safety    | San Francisco              |                         |
| [San Francisco Fire Calls](https://data.sfgov.org/d/nuek-vuh3) `sf-fire-calls`                                                                                   | Health & Safety    | San Francisco              |                         |
| [Seattle Fire 911 Calls](https://data.seattle.gov/d/kzjm-xkqj) `seattle-fire-911`                                                                                | Health & Safety    | Seattle                    |                         |
| [Dallas Police Incidents](https://www.dallasopendata.com/d/qv6i-rri7) `dallas-police-incidents`                                                                  | Health & Safety    | Dallas                     |                         |
| [Los Angeles Police Calls](https://data.lacity.org/d/xjgu-z4ju) `la-police-calls`                                                                                | Health & Safety    | Los Angeles                |                         |
| [Los Angeles Crime Reports](https://data.lacity.org/d/k7nn-b2ep) `la-police-crime`                                                                               | Health & Safety    | Los Angeles                | jq                      |
| [Seattle Police 911 Calls](https://data.seattle.gov/d/33kz-ixgy) `seattle-police-911`                                                                            | Health & Safety    | Seattle                    | jq                      |
| [Seattle Crime Reports](https://data.seattle.gov/d/tazs-3rd5) `seattle-police-crime`                                                                             | Health & Safety    | Seattle                    |                         |
| [New Orleans Police Calls](https://data.nola.gov/d/es9j-6y5d) `new-orleans-police-calls`                                                                         | Health & Safety    | New Orleans                |                         |
| [Cincinnati Police Calls](https://data.cincinnati-oh.gov/d/y8vb-stgi) `cincinnati-police-calls`                                                                  | Health & Safety    | Cincinnati                 |                         |
| [Cincinnati Crime Reports](https://data.cincinnati-oh.gov/d/t9kw-3jfx) `cincinnati-crime`                                                                        | Health & Safety    | Cincinnati                 |                         |
| [Kansas City Police Calls](https://data.kcmo.org/d/4cef-rqti) `kansas-city-police-calls`                                                                         | Health & Safety    | Kansas City                |                         |
| [Montgomery County (MD) Crime](https://data.montgomerycountymd.gov/d/icn6-v9z3) `montgomery-county-crime`                                                        | Health & Safety    | Montgomery County, MD      |                         |
| [Prince George’s County Crime](https://data.princegeorgescountymd.gov/d/xjru-idbe) `prince-georges-crime`                                                        | Health & Safety    | Prince George’s County, MD |                         |
| [Baton Rouge Crime](https://data.brla.gov/d/6zc2-imdr) `baton-rouge-crime`                                                                                       | Health & Safety    | Baton Rouge                |                         |
| [Gainesville Crime](https://data.cityofgainesville.org/d/gvua-xt9q) `gainesville-crime`                                                                          | Health & Safety    | Gainesville, FL            |                         |
| [Honolulu Police Incidents](https://data.honolulu.gov/d/vg88-5rn5) `honolulu-police-incidents`                                                                   | Health & Safety    | Honolulu                   |                         |
| [Austin Crime Reports](https://datahub.austintexas.gov/d/fdj4-gpfu) `austin-crime`                                                                               | Health & Safety    | Austin                     |                         |
| [Washington DC Crime](https://opendata.dc.gov/datasets/DCGIS::crime-incidents-in-the-last-30-days) `dc-crime`                                                    | Health & Safety    | Washington, DC             |                         |
| [Boston Crime Reports](https://data.boston.gov/dataset/crime-incident-reports-august-2015-to-date-source-new-system) `boston-crime`                              | Health & Safety    | Boston                     |                         |
| [Philadelphia Crime](https://opendataphilly.org/datasets/crime-incidents/) `philadelphia-crime`                                                                  | Health & Safety    | Philadelphia               |                         |
| [Philadelphia Shootings](https://opendataphilly.org/datasets/shooting-victims/) `philadelphia-shootings`                                                         | Health & Safety    | Philadelphia               |                         |
| [Austin Traffic Incidents](https://datahub.austintexas.gov/d/dx9v-zd7x) `austin-traffic-incidents`                                                               | Health & Safety    | Austin                     |                         |
| [Winnipeg Fire & Paramedic Calls](https://data.winnipeg.ca/d/yg42-q284) `winnipeg-fire-ems`                                                                      | Health & Safety    | Winnipeg                   |                         |
| [Montgomery County (MD) Fire & Rescue](https://data.montgomerycountymd.gov/d/v68m-9rt9) `montgomery-county-fire-ems`                                             | Health & Safety    | Montgomery County, MD      |                         |
| [Everett Fire 911 Calls](https://data.everettwa.gov/d/w35j-83t3) `everett-fire-911`                                                                              | Health & Safety    | Everett, WA                |                         |
| [Bloomington (IN) Police Calls](https://data.bloomington.in.gov/d/t5xf-ggw6) `bloomington-police-calls`                                                          | Health & Safety    | Bloomington, IN            |                         |
| [Chicago Traffic Crashes](https://data.cityofchicago.org/d/85ca-t3if) `chicago-crashes`                                                                          | Health & Safety    | Chicago                    |                         |
| [Austin Traffic Crashes](https://datahub.austintexas.gov/d/y2wy-tgr5) `austin-crashes`                                                                           | Health & Safety    | Austin                     |                         |
| [San Francisco Injury Crashes](https://data.sfgov.org/d/ubvf-ztfx) `sf-crashes`                                                                                  | Health & Safety    | San Francisco              |                         |
| [Somerville Crashes](https://data.somervillema.gov/d/mtik-28va) `somerville-crashes`                                                                             | Health & Safety    | Somerville, MA             |                         |
| [Boise Police Calls](https://opendata.cityofboise.org) `boise-police-calls`                                                                                      | Health & Safety    | Boise                      |                         |
| [Boulder Police Calls](https://open-data.bouldercolorado.gov) `boulder-police-calls`                                                                             | Health & Safety    | Boulder                    |                         |
| [Cleveland Fire & EMS Calls](https://data.clevelandohio.gov) `cleveland-fire`                                                                                    | Health & Safety    | Cleveland                  |                         |
| [Fort Worth Crime](https://data.fortworthtexas.gov) `fort-worth-crime`                                                                                           | Health & Safety    | Fort Worth                 |                         |
| [Louisville Crime](https://data.louisvilleky.gov) `louisville-crime`                                                                                             | Health & Safety    | Louisville                 |                         |
| [Minneapolis Crime](https://opendata.minneapolismn.gov) `minneapolis-crime`                                                                                      | Health & Safety    | Minneapolis                |                         |
| [Philadelphia Fire Incidents](https://opendataphilly.org) `philadelphia-fire`                                                                                    | Health & Safety    | Philadelphia               |                         |
| [Raleigh Crime](https://data-ral.opendata.arcgis.com) `raleigh-crime`                                                                                            | Health & Safety    | Raleigh                    |                         |
| [Worcester Police Log](https://opendata.worcesterma.gov) `worcester-police-log`                                                                                  | Health & Safety    | Worcester                  |                         |
| [Sacramento Police Calls](https://data.cityofsacramento.org) `sacramento-police-calls`                                                                           | Health & Safety    | Sacramento                 |                         |
| [Dallas Dog Bites](https://www.dallasopendata.com/d/pe63-26ny) `dallas-dog-bites`                                                                                | Health & Safety    | Dallas                     |                         |
| [NYC 311: Police Department](https://data.cityofnewyork.us/d/erm2-nwe9) `nyc-311-nypd`                                                                           | Cities             | New York City              |                         |
| [NYC 311: Housing Preservation & Development](https://data.cityofnewyork.us/d/erm2-nwe9) `nyc-311-hpd`                                                           | Cities             | New York City              |                         |
| [NYC 311: Sanitation](https://data.cityofnewyork.us/d/erm2-nwe9) `nyc-311-dsny`                                                                                  | Cities             | New York City              |                         |
| [NYC 311: Transportation](https://data.cityofnewyork.us/d/erm2-nwe9) `nyc-311-dot`                                                                               | Cities             | New York City              |                         |
| [NYC 311: Environmental Protection](https://data.cityofnewyork.us/d/erm2-nwe9) `nyc-311-dep`                                                                     | Cities             | New York City              |                         |
| [NYC 311: Health & Mental Hygiene](https://data.cityofnewyork.us/d/erm2-nwe9) `nyc-311-dohmh`                                                                    | Cities             | New York City              |                         |
| [NYC 311: Parks & Recreation](https://data.cityofnewyork.us/d/erm2-nwe9) `nyc-311-dpr`                                                                           | Cities             | New York City              |                         |
| [NYC 311: Buildings](https://data.cityofnewyork.us/d/erm2-nwe9) `nyc-311-dob`                                                                                    | Cities             | New York City              |                         |
| [NYC 311: Homeless Services](https://data.cityofnewyork.us/d/erm2-nwe9) `nyc-311-dhs`                                                                            | Cities             | New York City              |                         |
| [NYC 311: Taxi & Limousine Commission](https://data.cityofnewyork.us/d/erm2-nwe9) `nyc-311-tlc`                                                                  | Cities             | New York City              |                         |
| [NYC 311: Consumer & Worker Protection](https://data.cityofnewyork.us/d/erm2-nwe9) `nyc-311-dcwp`                                                                | Cities             | New York City              |                         |
| [NYC 311: Economic Development Corp.](https://data.cityofnewyork.us/d/erm2-nwe9) `nyc-311-edc`                                                                   | Cities             | New York City              |                         |
| [NYC 311: Education](https://data.cityofnewyork.us/d/erm2-nwe9) `nyc-311-doe`                                                                                    | Cities             | New York City              |                         |
| [NYC Permitted Events](https://data.cityofnewyork.us/d/tvpp-9vvx) `nyc-permitted-events`                                                                         | Cities             | New York City              |                         |
| [Chicago 311](https://data.cityofchicago.org/d/v6vf-nfxy) `chicago-311`                                                                                          | Cities             | Chicago                    |                         |
| [San Francisco 311](https://data.sfgov.org/d/vw6y-z8j6) `sf-311`                                                                                                 | Cities             | San Francisco              |                         |
| [Austin 311](https://data.austintexas.gov/d/xwdj-i9he) `austin-311`                                                                                              | Cities             | Austin                     |                         |
| [New Orleans 311](https://data.nola.gov/d/2jgv-pqrq) `new-orleans-311`                                                                                           | Cities             | New Orleans                |                         |
| [Kansas City 311](https://data.kcmo.org/d/d4px-6rwg) `kansas-city-311`                                                                                           | Cities             | Kansas City                |                         |
| [NYC Evictions](https://data.cityofnewyork.us/d/6z8x-wfk4) `nyc-evictions`                                                                                       | Cities             | New York City              |                         |
| [San Francisco Building Permits](https://data.sfgov.org/d/i98e-djp9) `sf-building-permits`                                                                       | Cities             | San Francisco              |                         |
| [Edmonton 311](https://data.edmonton.ca/d/q7ua-agfg) `edmonton-311`                                                                                              | Cities             | Edmonton                   |                         |
| [Calgary 311](https://data.calgary.ca/d/iahh-g8bj) `calgary-311`                                                                                                 | Cities             | Calgary                    |                         |
| [Winnipeg 311](https://data.winnipeg.ca/d/u7f6-5326) `winnipeg-311`                                                                                              | Cities             | Winnipeg                   |                         |
| [Boston 311](https://data.boston.gov/dataset/311-service-requests) `boston-311`                                                                                  | Cities             | Boston                     |                         |
| [San Francisco Eviction Notices](https://data.sfgov.org/d/5cei-gny5) `sf-eviction-notices`                                                                       | Cities             | San Francisco              | jq                      |
| [NYC Housing Violations](https://data.cityofnewyork.us/d/wvxf-dwi5) `nyc-housing-violations`                                                                     | Cities             | New York City              |                         |
| [The City Record (NYC)](https://a856-cityrecord.nyc.gov/) `nyc-city-record`                                                                                      | Cities             | New York City              |                         |
| [Calgary Building Permits](https://data.calgary.ca/d/c2es-76ed) `calgary-building-permits`                                                                       | Cities             | Calgary                    |                         |
| [Chicago Business Licenses](https://data.cityofchicago.org/d/r5kz-chrr) `chicago-business-licenses`                                                              | Cities             | Chicago                    |                         |
| [Chicago Food Inspections](https://data.cityofchicago.org/d/4ijn-s7e5) `chicago-food-inspections`                                                                | Cities             | Chicago                    |                         |
| [Washington DC 311](https://opendata.dc.gov) `dc-311`                                                                                                            | Cities             | Washington, DC             |                         |
| [Cleveland 311](https://data.clevelandohio.gov) `cleveland-311`                                                                                                  | Cities             | Cleveland                  |                         |
| [Dallas 311](https://www.dallasopendata.com/d/d7e7-envw) `dallas-311`                                                                                            | Cities             | Dallas                     |                         |
| [Austin Animal Center Intakes](https://data.austintexas.gov/d/pyqf-r2dc) `austin-animal-intakes`                                                                 | Cities             | Austin                     |                         |
| [Austin Animal Center Outcomes](https://data.austintexas.gov/d/gsvs-ypi7) `austin-animal-outcomes`                                                               | Cities             | Austin                     |                         |
| [Chicago Building Violations](https://data.cityofchicago.org/d/22u3-xenr) `chicago-building-violations`                                                          | Cities             | Chicago                    |                         |
| [Chicago Utility Strikes](https://data.cityofchicago.org/d/nphj-5zur) `chicago-utility-strikes`                                                                  | Cities             | Chicago                    |                         |
| [Cincinnati Code Enforcement](https://data.cincinnati-oh.gov/d/cncm-znd6) `cincinnati-code-enforcement`                                                          | Cities             | Cincinnati                 |                         |
| [King County Food Inspections](https://data.kingcounty.gov/d/r878-4sxa) `king-county-food-inspections`                                                           | Cities             | Seattle                    | jq                      |
| [Montgomery County Food Inspections](https://data.montgomerycountymd.gov/d/dkrp-gr48) `montgomery-food-inspections`                                              | Cities             | Montgomery County, MD      | jq                      |
| [Edmonton Parking Tickets](https://data.edmonton.ca/d/xb8m-zs67) `edmonton-parking-tickets`                                                                      | Cities             | Edmonton                   |                         |
| [FCC Consumer Complaints](https://www.fcc.gov/consumer-help-center-data) `fcc-complaints`                                                                        | Government & Law   | United States              |                         |
| [On This Day: Events](https://en.wikipedia.org/wiki/Wikipedia:Selected_anniversaries) `wikipedia-events`                                                         | Culture & Media    | Global                     |                         |
| [On This Day: Births](https://en.wikipedia.org/wiki/Wikipedia:Selected_anniversaries) `wikipedia-births`                                                         | Culture & Media    | Global                     |                         |
| [On This Day: Deaths](https://en.wikipedia.org/wiki/Wikipedia:Selected_anniversaries) `wikipedia-deaths`                                                         | Culture & Media    | Global                     |                         |
| [On This Day (German Wikipedia)](https://de.wikipedia.org/) `wikipedia-events-de`                                                                                | Culture & Media    | Global                     |                         |
| [Born on This Day (German Wikipedia)](https://de.wikipedia.org/) `wikipedia-births-de`                                                                           | Culture & Media    | Global                     |                         |
| [Died on This Day (German Wikipedia)](https://de.wikipedia.org/) `wikipedia-deaths-de`                                                                           | Culture & Media    | Global                     |                         |
| [On This Day (French Wikipedia)](https://fr.wikipedia.org/) `wikipedia-events-fr`                                                                                | Culture & Media    | Global                     |                         |
| [Born on This Day (French Wikipedia)](https://fr.wikipedia.org/) `wikipedia-births-fr`                                                                           | Culture & Media    | Global                     |                         |
| [Died on This Day (French Wikipedia)](https://fr.wikipedia.org/) `wikipedia-deaths-fr`                                                                           | Culture & Media    | Global                     |                         |
| [On This Day (Spanish Wikipedia)](https://es.wikipedia.org/) `wikipedia-events-es`                                                                               | Culture & Media    | Global                     |                         |
| [Born on This Day (Spanish Wikipedia)](https://es.wikipedia.org/) `wikipedia-births-es`                                                                          | Culture & Media    | Global                     |                         |
| [Died on This Day (Spanish Wikipedia)](https://es.wikipedia.org/) `wikipedia-deaths-es`                                                                          | Culture & Media    | Global                     |                         |
| [On This Day (Italian Wikipedia)](https://it.wikipedia.org/) `wikipedia-events-it`                                                                               | Culture & Media    | Global                     |                         |
| [On This Day (Portuguese Wikipedia)](https://pt.wikipedia.org/) `wikipedia-events-pt`                                                                            | Culture & Media    | Global                     |                         |
| [Born on This Day (Portuguese Wikipedia)](https://pt.wikipedia.org/) `wikipedia-births-pt`                                                                       | Culture & Media    | Global                     |                         |
| [Died on This Day (Portuguese Wikipedia)](https://pt.wikipedia.org/) `wikipedia-deaths-pt`                                                                       | Culture & Media    | Global                     |                         |
| [On This Day (Russian Wikipedia)](https://ru.wikipedia.org/) `wikipedia-events-ru`                                                                               | Culture & Media    | Global                     |                         |
| [Born on This Day (Russian Wikipedia)](https://ru.wikipedia.org/) `wikipedia-births-ru`                                                                          | Culture & Media    | Global                     |                         |
| [Died on This Day (Russian Wikipedia)](https://ru.wikipedia.org/) `wikipedia-deaths-ru`                                                                          | Culture & Media    | Global                     |                         |
| [On This Day (Swedish Wikipedia)](https://sv.wikipedia.org/) `wikipedia-events-sv`                                                                               | Culture & Media    | Global                     |                         |
| [Born on This Day (Swedish Wikipedia)](https://sv.wikipedia.org/) `wikipedia-births-sv`                                                                          | Culture & Media    | Global                     |                         |
| [Died on This Day (Swedish Wikipedia)](https://sv.wikipedia.org/) `wikipedia-deaths-sv`                                                                          | Culture & Media    | Global                     |                         |
| [On This Day (Turkish Wikipedia)](https://tr.wikipedia.org/) `wikipedia-events-tr`                                                                               | Culture & Media    | Global                     |                         |
| [Born on This Day (Turkish Wikipedia)](https://tr.wikipedia.org/) `wikipedia-births-tr`                                                                          | Culture & Media    | Global                     |                         |
| [Died on This Day (Turkish Wikipedia)](https://tr.wikipedia.org/) `wikipedia-deaths-tr`                                                                          | Culture & Media    | Global                     |                         |
| [On This Day (Ukrainian Wikipedia)](https://uk.wikipedia.org/) `wikipedia-events-uk`                                                                             | Culture & Media    | Global                     |                         |
| [Born on This Day (Ukrainian Wikipedia)](https://uk.wikipedia.org/) `wikipedia-births-uk`                                                                        | Culture & Media    | Global                     |                         |
| [Died on This Day (Ukrainian Wikipedia)](https://uk.wikipedia.org/) `wikipedia-deaths-uk`                                                                        | Culture & Media    | Global                     |                         |
| [On This Day (Arabic Wikipedia)](https://ar.wikipedia.org/) `wikipedia-events-ar`                                                                                | Culture & Media    | Global                     |                         |
| [Born on This Day (Arabic Wikipedia)](https://ar.wikipedia.org/) `wikipedia-births-ar`                                                                           | Culture & Media    | Global                     |                         |
| [Died on This Day (Arabic Wikipedia)](https://ar.wikipedia.org/) `wikipedia-deaths-ar`                                                                           | Culture & Media    | Global                     |                         |
| [Most-Read Wikipedia Articles](https://wikimedia.org/api/rest_v1/#/Pageviews%20data) `wikipedia-most-read`                                                       | Culture & Media    | Global                     |                         |
| [Most-Read German Wikipedia](https://pageviews.wmcloud.org/topviews/?project=de.wikipedia.org) `wikipedia-most-read-de`                                          | Culture & Media    | Global                     |                         |
| [Most-Read French Wikipedia](https://pageviews.wmcloud.org/topviews/?project=fr.wikipedia.org) `wikipedia-most-read-fr`                                          | Culture & Media    | Global                     |                         |
| [Most-Read Spanish Wikipedia](https://pageviews.wmcloud.org/topviews/?project=es.wikipedia.org) `wikipedia-most-read-es`                                         | Culture & Media    | Global                     |                         |
| [Most-Read Italian Wikipedia](https://pageviews.wmcloud.org/topviews/?project=it.wikipedia.org) `wikipedia-most-read-it`                                         | Culture & Media    | Global                     |                         |
| [Most-Read Japanese Wikipedia](https://pageviews.wmcloud.org/topviews/?project=ja.wikipedia.org) `wikipedia-most-read-ja`                                        | Culture & Media    | Global                     |                         |
| [Most-Read Russian Wikipedia](https://pageviews.wmcloud.org/topviews/?project=ru.wikipedia.org) `wikipedia-most-read-ru`                                         | Culture & Media    | Global                     |                         |
| [Most-Read Portuguese Wikipedia](https://pageviews.wmcloud.org/topviews/?project=pt.wikipedia.org) `wikipedia-most-read-pt`                                      | Culture & Media    | Global                     |                         |
| [Most-Read Chinese Wikipedia](https://pageviews.wmcloud.org/topviews/?project=zh.wikipedia.org) `wikipedia-most-read-zh`                                         | Culture & Media    | Global                     |                         |
| [Most-Read Polish Wikipedia](https://pageviews.wmcloud.org/topviews/?project=pl.wikipedia.org) `wikipedia-most-read-pl`                                          | Culture & Media    | Global                     |                         |
| [Most-Read Dutch Wikipedia](https://pageviews.wmcloud.org/topviews/?project=nl.wikipedia.org) `wikipedia-most-read-nl`                                           | Culture & Media    | Global                     |                         |
| [Most-Read Arabic Wikipedia](https://pageviews.wmcloud.org/topviews/?project=ar.wikipedia.org) `wikipedia-most-read-ar`                                          | Culture & Media    | Global                     |                         |
| [Most-Read Swedish Wikipedia](https://pageviews.wmcloud.org/topviews/?project=sv.wikipedia.org) `wikipedia-most-read-sv`                                         | Culture & Media    | Global                     |                         |
| [Most-Read Ukrainian Wikipedia](https://pageviews.wmcloud.org/topviews/?project=uk.wikipedia.org) `wikipedia-most-read-uk`                                       | Culture & Media    | Global                     |                         |
| [Most-Read Persian Wikipedia](https://pageviews.wmcloud.org/topviews/?project=fa.wikipedia.org) `wikipedia-most-read-fa`                                         | Culture & Media    | Global                     |                         |
| [Most-Read Hebrew Wikipedia](https://pageviews.wmcloud.org/topviews/?project=he.wikipedia.org) `wikipedia-most-read-he`                                          | Culture & Media    | Global                     |                         |
| [Most-Read Korean Wikipedia](https://pageviews.wmcloud.org/topviews/?project=ko.wikipedia.org) `wikipedia-most-read-ko`                                          | Culture & Media    | Global                     |                         |
| [Most-Read Turkish Wikipedia](https://pageviews.wmcloud.org/topviews/?project=tr.wikipedia.org) `wikipedia-most-read-tr`                                         | Culture & Media    | Global                     |                         |
| [Most-Read Indonesian Wikipedia](https://pageviews.wmcloud.org/topviews/?project=id.wikipedia.org) `wikipedia-most-read-id`                                      | Culture & Media    | Global                     |                         |
| [Most-Read Vietnamese Wikipedia](https://pageviews.wmcloud.org/topviews/?project=vi.wikipedia.org) `wikipedia-most-read-vi`                                      | Culture & Media    | Global                     |                         |
| [Most-Read Czech Wikipedia](https://pageviews.wmcloud.org/topviews/?project=cs.wikipedia.org) `wikipedia-most-read-cs`                                           | Culture & Media    | Global                     |                         |
| [Most-Read Finnish Wikipedia](https://pageviews.wmcloud.org/topviews/?project=fi.wikipedia.org) `wikipedia-most-read-fi`                                         | Culture & Media    | Global                     |                         |
| [Most-Read Hungarian Wikipedia](https://pageviews.wmcloud.org/topviews/?project=hu.wikipedia.org) `wikipedia-most-read-hu`                                       | Culture & Media    | Global                     |                         |
| [Most-Read Norwegian Wikipedia](https://pageviews.wmcloud.org/topviews/?project=no.wikipedia.org) `wikipedia-most-read-no`                                       | Culture & Media    | Global                     |                         |
| [Most-Read Romanian Wikipedia](https://pageviews.wmcloud.org/topviews/?project=ro.wikipedia.org) `wikipedia-most-read-ro`                                        | Culture & Media    | Global                     |                         |
| [Most-Read Thai Wikipedia](https://pageviews.wmcloud.org/topviews/?project=th.wikipedia.org) `wikipedia-most-read-th`                                            | Culture & Media    | Global                     |                         |
| [Public Holidays](https://date.nager.at/) `public-holidays`                                                                                                      | Culture & Media    | Global                     | jq                      |
| [Holidays & Observances](https://en.wikipedia.org/wiki/Wikipedia:Selected_anniversaries) `wikipedia-holidays`                                                    | Culture & Media    | Global                     |                         |
| [Hacker News Front Page](https://hn.algolia.com/api) `hacker-news`                                                                                               | Culture & Media    | Global                     |                         |
| [TV Schedule](https://www.tvmaze.com/api) `tv-schedule`                                                                                                          | Culture & Media    | United States              |                         |
| [Streaming Releases](https://www.tvmaze.com/api) `streaming-premieres`                                                                                           | Culture & Media    | United States              |                         |
| [Wikipedia Featured Content](https://en.wikipedia.org/wiki/Main_Page) `wikipedia-featured`                                                                       | Culture & Media    | Global                     | jq                      |
| [Show HN](https://news.ycombinator.com/show) `show-hn`                                                                                                           | Culture & Media    | Global                     |                         |
| [Stack Overflow Questions](https://stackoverflow.com/questions) `stack-overflow`                                                                                 | Culture & Media    | Global                     |                         |
| [Super User](https://superuser.com/questions) `stackexchange-superuser`                                                                                          | Culture & Media    | Global                     |                         |
| [Server Fault](https://serverfault.com/questions) `stackexchange-serverfault`                                                                                    | Culture & Media    | Global                     |                         |
| [Ask Ubuntu](https://askubuntu.com/questions) `stackexchange-askubuntu`                                                                                          | Culture & Media    | Global                     |                         |
| [Mathematics Stack Exchange](https://math.stackexchange.com/questions) `stackexchange-math`                                                                      | Culture & Media    | Global                     |                         |
| [MathOverflow](https://mathoverflow.net/questions) `stackexchange-mathoverflow`                                                                                  | Culture & Media    | Global                     |                         |
| [Physics Stack Exchange](https://physics.stackexchange.com/questions) `stackexchange-physics`                                                                    | Culture & Media    | Global                     |                         |
| [Cross Validated](https://stats.stackexchange.com/questions) `stackexchange-stats`                                                                               | Culture & Media    | Global                     |                         |
| [Unix & Linux Stack Exchange](https://unix.stackexchange.com/questions) `stackexchange-unix`                                                                     | Culture & Media    | Global                     |                         |
| [TeX Stack Exchange](https://tex.stackexchange.com/questions) `stackexchange-tex`                                                                                | Culture & Media    | Global                     |                         |
| [English Language & Usage](https://english.stackexchange.com/questions) `stackexchange-english`                                                                  | Culture & Media    | Global                     |                         |
| [Academia Stack Exchange](https://academia.stackexchange.com/questions) `stackexchange-academia`                                                                 | Culture & Media    | Global                     |                         |
| [Travel Stack Exchange](https://travel.stackexchange.com/questions) `stackexchange-travel`                                                                       | Culture & Media    | Global                     |                         |
| [Seasoned Advice](https://cooking.stackexchange.com/questions) `stackexchange-cooking`                                                                           | Culture & Media    | Global                     |                         |
| [Home Improvement Stack Exchange](https://diy.stackexchange.com/questions) `stackexchange-diy`                                                                   | Culture & Media    | Global                     |                         |
| [Worldbuilding Stack Exchange](https://worldbuilding.stackexchange.com/questions) `stackexchange-worldbuilding`                                                  | Culture & Media    | Global                     |                         |
| [Science Fiction & Fantasy Stack Exchange](https://scifi.stackexchange.com/questions) `stackexchange-scifi`                                                      | Culture & Media    | Global                     |                         |
| [Powerball](https://data.ny.gov/d/d6yy-54nr) `powerball`                                                                                                         | Culture & Media    | United States              |                         |
| [Mega Millions](https://data.ny.gov/d/5xaw-6ayf) `mega-millions`                                                                                                 | Culture & Media    | United States              |                         |
| [Millionaire for Life](https://data.ny.gov/d/a4w9-a3tp) `millionaire-for-life`                                                                                   | Culture & Media    | United States              |                         |
| [NY Quick Draw](https://data.ny.gov/d/7sqk-ycpk) `ny-quick-draw`                                                                                                 | Culture & Media    | New York                   |                         |
| [NY Lottery Draws](https://data.ny.gov/browse?q=lottery) `ny-lottery`                                                                                            | Culture & Media    | New York                   | jq                      |
| [National Park Events](https://www.nps.gov/planyourvisit/calendar.htm) `nps-events`                                                                              | Culture & Media    | United States              | key: `DATA_GOV_API_KEY` |
| [New GitHub Repos](https://github.com/search?q=stars%3A%3E10&type=repositories) `github-new-repos`                                                               | Culture & Media    | Global                     |                         |
| [Ask HN](https://news.ycombinator.com/ask) `ask-hn`                                                                                                              | Culture & Media    | Global                     |                         |
| [SEC 8-K Filings](https://efts.sec.gov/LATEST/search-index?q=&forms=8-K) `sec-8k-filings`                                                                        | Economy            | United States              |                         |
| [US Public Debt](https://fiscaldata.treasury.gov/datasets/debt-to-the-penny/) `us-debt`                                                                          | Economy            | United States              |                         |
| [Exchange Rates](https://frankfurter.dev/) `exchange-rates`                                                                                                      | Economy            | Global                     | jq                      |
| [Treasury Daily Cash](https://fiscaldata.treasury.gov/datasets/daily-treasury-statement/) `treasury-cash`                                                        | Economy            | United States              | jq                      |
| [Treasury Deposits & Withdrawals](https://fiscaldata.treasury.gov/datasets/daily-treasury-statement/deposits-and-withdrawals-of-operating-cash) `treasury-flows` | Economy            | United States              |                         |
| [Fed Reference Rates](https://www.newyorkfed.org/markets/reference-rates) `nyfed-rates`                                                                          | Economy            | United States              |                         |
| [Bank Mergers & Changes](https://banks.data.fdic.gov/bankfind-suite/oscr) `bank-changes`                                                                         | Economy            | United States              |                         |
| [Bitcoin Price](https://docs.kraken.com/api/docs/rest-api/get-ohlc-data) `bitcoin-price`                                                                         | Economy            | Global                     | jq                      |
| [Bitcoin Blocks](https://www.blockchain.com/explorer) `bitcoin-blocks`                                                                                           | Economy            | Global                     |                         |
| [SEC IPO Registrations](https://efts.sec.gov/LATEST/search-index?q=&forms=S-1,F-1,S-1/A,F-1/A) `sec-ipo-filings`                                                 | Economy            | United States              |                         |
| [SEC Annual Reports](https://efts.sec.gov/LATEST/search-index?q=&forms=10-K,20-F,40-F) `sec-annual-reports`                                                      | Economy            | United States              |                         |
| [SEC Activist Stakes](https://efts.sec.gov/LATEST/search-index?q=&forms=SCHEDULE 13D,SCHEDULE 13D/A,SC 13D,SC 13D/A) `sec-activist-stakes`                       | Economy            | United States              |                         |
| [SEC Quarterly Reports](https://efts.sec.gov/LATEST/search-index?q=&forms=10-Q) `sec-quarterly-reports`                                                          | Economy            | United States              |                         |
| [SEC Private Placements](https://efts.sec.gov/LATEST/search-index?q=&forms=D) `sec-private-placements`                                                           | Economy            | United States              |                         |
| [SEC Proxy Statements](https://efts.sec.gov/LATEST/search-index?q=&forms=DEF 14A,DEFM14A) `sec-proxy-statements`                                                 | Economy            | United States              |                         |
| [SEC Merger Registrations](https://efts.sec.gov/LATEST/search-index?q=&forms=S-4,F-4,S-4/A,F-4/A) `sec-merger-registrations`                                     | Economy            | United States              |                         |
| [SEC Delistings](https://efts.sec.gov/LATEST/search-index?q=&forms=25-NSE,25) `sec-delistings`                                                                   | Economy            | United States              |                         |
| [SEC Passive Stakes](https://efts.sec.gov/LATEST/search-index?q=&forms=SCHEDULE 13G,SCHEDULE 13G/A,SC 13G,SC 13G/A) `sec-passive-stakes`                         | Economy            | United States              |                         |
| [SEC Shelf Registrations](https://efts.sec.gov/LATEST/search-index?q=&forms=S-3,F-3,S-3ASR,F-3ASR) `sec-shelf-registrations`                                     | Economy            | United States              |                         |
| [SEC Foreign Issuer Reports](https://efts.sec.gov/LATEST/search-index?q=&forms=6-K) `sec-foreign-issuer-reports`                                                 | Economy            | United States              |                         |
| [SEC Final Prospectuses](https://efts.sec.gov/LATEST/search-index?q=&forms=424B4) `sec-final-prospectuses`                                                       | Economy            | United States              |                         |
| [SEC Exchange Listings](https://efts.sec.gov/LATEST/search-index?q=&forms=8-A12B) `sec-exchange-listings`                                                        | Economy            | United States              |                         |
| [SEC Late Filing Notices](https://efts.sec.gov/LATEST/search-index?q=&forms=NT 10-K,NT 10-Q,NT 20-F) `sec-late-filings`                                          | Economy            | United States              |                         |
| [SEC Deregistrations](https://efts.sec.gov/LATEST/search-index?q=&forms=15-12B,15-12G,15-15D) `sec-deregistrations`                                              | Economy            | United States              |                         |
| [SEC Tender Offers](https://efts.sec.gov/LATEST/search-index?q=&forms=SC TO-T,SC TO-I,SC 14D9) `sec-tender-offers`                                               | Economy            | United States              |                         |
| [SEC Going-Private Deals](https://efts.sec.gov/LATEST/search-index?q=&forms=SC 13E3) `sec-going-private`                                                         | Economy            | United States              |                         |
| [SEC Regulation A Offerings](https://efts.sec.gov/LATEST/search-index?q=&forms=1-A,1-A/A) `sec-reg-a-offerings`                                                  | Economy            | United States              |                         |
| [SEC Crowdfunding Offerings](https://efts.sec.gov/LATEST/search-index?q=&forms=C) `sec-crowdfunding`                                                             | Economy            | United States              |                         |
| [CFPB Consumer Complaints](https://www.consumerfinance.gov/data-research/consumer-complaints/) `cfpb-complaints`                                                 | Economy            | United States              | jq                      |
| [US Electricity Generation](https://www.eia.gov/electricity/gridmonitor/) `us-power-generation`                                                                  | Economy            | United States              | jq, key: `EIA_API_KEY`  |
| [Ether Price](https://docs.kraken.com/api/docs/rest-api/get-ohlc-data) `ether-price`                                                                             | Economy            | Global                     | jq                      |
| [Solana Price](https://docs.kraken.com/api/docs/rest-api/get-ohlc-data) `solana-price`                                                                           | Economy            | Global                     | jq                      |
| [XRP Price](https://docs.kraken.com/api/docs/rest-api/get-ohlc-data) `xrp-price`                                                                                 | Economy            | Global                     | jq                      |
| [Dogecoin Price](https://docs.kraken.com/api/docs/rest-api/get-ohlc-data) `dogecoin-price`                                                                       | Economy            | Global                     | jq                      |
| [Cardano Price](https://docs.kraken.com/api/docs/rest-api/get-ohlc-data) `cardano-price`                                                                         | Economy            | Global                     | jq                      |
| [Litecoin Price](https://docs.kraken.com/api/docs/rest-api/get-ohlc-data) `litecoin-price`                                                                       | Economy            | Global                     | jq                      |
| [Bank of Canada Exchange Rates](https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/) `bank-of-canada-rates`                                         | Economy            | Canada                     |                         |
| [MLB Games](https://statsapi.mlb.com/) `mlb`                                                                                                                     | Sports             | North America              |                         |
| [NHL Games](https://www.nhl.com/schedule) `nhl`                                                                                                                  | Sports             | North America              |                         |
| [NBA Games](https://www.espn.com/nba/schedule) `nba`                                                                                                             | Sports             | North America              |                         |
| [WNBA Games](https://www.espn.com/wnba/schedule) `wnba`                                                                                                          | Sports             | North America              |                         |
| [NFL Games](https://www.espn.com/nfl/schedule) `nfl`                                                                                                             | Sports             | North America              |                         |
| [Premier League](https://www.espn.com/eng.1/schedule) `premier-league`                                                                                           | Sports             | Global                     |                         |
| [UEFA Champions League](https://www.espn.com/uefa.champions/schedule) `champions-league`                                                                         | Sports             | Global                     |                         |
| [MLS](https://www.espn.com/usa.1/schedule) `mls`                                                                                                                 | Sports             | Global                     |                         |
| [NWSL](https://www.espn.com/usa.nwsl/schedule) `nwsl`                                                                                                            | Sports             | Global                     |                         |
| [La Liga](https://www.espn.com/esp.1/schedule) `la-liga`                                                                                                         | Sports             | Global                     |                         |
| [Bundesliga](https://www.espn.com/ger.1/schedule) `bundesliga`                                                                                                   | Sports             | Global                     |                         |
| [Serie A](https://www.espn.com/ita.1/schedule) `serie-a`                                                                                                         | Sports             | Global                     |                         |
| [Ligue 1](https://www.espn.com/fra.1/schedule) `ligue-1`                                                                                                         | Sports             | Global                     |                         |
| [UEFA Europa League](https://www.espn.com/uefa.europa/schedule) `europa-league`                                                                                  | Sports             | Global                     |                         |
| [College Football](https://www.espn.com/college-football/schedule) `college-football`                                                                            | Sports             | North America              |                         |
| [Men’s College Basketball](https://www.espn.com/mens-college-basketball/schedule) `mens-college-basketball`                                                      | Sports             | North America              |                         |
| [Women’s College Basketball](https://www.espn.com/womens-college-basketball/schedule) `womens-college-basketball`                                                | Sports             | North America              |                         |
| [UFC Events](https://www.espn.com/ufc/schedule) `ufc`                                                                                                            | Sports             | Global                     |                         |
| [Formula 1](https://www.espn.com/f1/schedule) `formula-1`                                                                                                        | Sports             | Global                     | jq                      |
| [Liga MX](https://www.espn.com/mex.1/schedule) `liga-mx`                                                                                                         | Sports             | Global                     |                         |
| [Brasileirão](https://www.espn.com/bra.1/schedule) `brasileirao`                                                                                                 | Sports             | Global                     |                         |
| [Argentine Primera División](https://www.espn.com/arg.1/schedule) `argentina-primera`                                                                            | Sports             | Global                     |                         |
| [Eredivisie](https://www.espn.com/ned.1/schedule) `eredivisie`                                                                                                   | Sports             | Global                     |                         |
| [Primeira Liga](https://www.espn.com/por.1/schedule) `primeira-liga`                                                                                             | Sports             | Global                     |                         |
| [Scottish Premiership](https://www.espn.com/sco.1/schedule) `scottish-premiership`                                                                               | Sports             | Global                     |                         |
| [EFL Championship](https://www.espn.com/eng.2/schedule) `efl-championship`                                                                                       | Sports             | Global                     |                         |
| [FA Cup](https://www.espn.com/eng.fa/schedule) `fa-cup`                                                                                                          | Sports             | Global                     |                         |
| [UEFA Conference League](https://www.espn.com/uefa.europa.conf/schedule) `conference-league`                                                                     | Sports             | Global                     |                         |
| [NBA G League](https://www.espn.com/nba-development/schedule) `g-league`                                                                                         | Sports             | North America              |                         |
| [NBL (Australia)](https://www.espn.com/nbl/schedule) `nbl`                                                                                                       | Sports             | Australia                  |                         |
| [Men’s College Hockey](https://www.espn.com/mens-college-hockey/schedule) `mens-college-hockey`                                                                  | Sports             | North America              |                         |
| [Women’s College Volleyball](https://www.espn.com/womens-college-volleyball/schedule) `womens-college-volleyball`                                                | Sports             | North America              |                         |
| [AFL](https://www.espn.com/afl/schedule) `afl`                                                                                                                   | Sports             | Australia                  |                         |
| [NASCAR Cup Series](https://www.espn.com/nascar-premier/schedule) `nascar-cup`                                                                                   | Sports             | North America              |                         |
| [Premiership Rugby](https://www.espn.com/267979/schedule) `premiership-rugby`                                                                                    | Sports             | Global                     |                         |
| [Women’s Super League](https://www.espn.com/eng.w.1/schedule) `wsl`                                                                                              | Sports             | Global                     |                         |
| [UEFA Women’s Champions League](https://www.espn.com/uefa.wchampions/schedule) `womens-champions-league`                                                         | Sports             | Global                     |                         |
| [Women’s FA Cup](https://www.espn.com/eng.w.fa/schedule) `womens-fa-cup`                                                                                         | Sports             | Global                     |                         |
| [EFL League One](https://www.espn.com/eng.3/schedule) `league-one`                                                                                               | Sports             | Global                     |                         |
| [EFL League Two](https://www.espn.com/eng.4/schedule) `league-two`                                                                                               | Sports             | Global                     |                         |
| [Carabao Cup](https://www.espn.com/eng.league_cup/schedule) `carabao-cup`                                                                                        | Sports             | Global                     |                         |
| [LaLiga 2](https://www.espn.com/esp.2/schedule) `laliga-2`                                                                                                       | Sports             | Global                     |                         |
| [Copa del Rey](https://www.espn.com/esp.copa_del_rey/schedule) `copa-del-rey`                                                                                    | Sports             | Global                     |                         |
| [2. Bundesliga](https://www.espn.com/ger.2/schedule) `2-bundesliga`                                                                                              | Sports             | Global                     |                         |
| [DFB-Pokal](https://www.espn.com/ger.dfb_pokal/schedule) `dfb-pokal`                                                                                             | Sports             | Global                     |                         |
| [Serie B](https://www.espn.com/ita.2/schedule) `serie-b`                                                                                                         | Sports             | Global                     |                         |
| [Coppa Italia](https://www.espn.com/ita.coppa_italia/schedule) `coppa-italia`                                                                                    | Sports             | Global                     |                         |
| [Ligue 2](https://www.espn.com/fra.2/schedule) `ligue-2`                                                                                                         | Sports             | Global                     |                         |
| [Coupe de France](https://www.espn.com/fra.coupe_de_france/schedule) `coupe-de-france`                                                                           | Sports             | Global                     |                         |
| [Belgian Pro League](https://www.espn.com/bel.1/schedule) `belgian-pro-league`                                                                                   | Sports             | Global                     |                         |
| [Austrian Bundesliga](https://www.espn.com/aut.1/schedule) `austrian-bundesliga`                                                                                 | Sports             | Global                     |                         |
| [Swiss Super League](https://www.espn.com/sui.1/schedule) `swiss-super-league`                                                                                   | Sports             | Global                     |                         |
| [Danish Superliga](https://www.espn.com/den.1/schedule) `danish-superliga`                                                                                       | Sports             | Global                     |                         |
| [Greek Super League](https://www.espn.com/gre.1/schedule) `greek-super-league`                                                                                   | Sports             | Global                     |                         |
| [Süper Lig](https://www.espn.com/tur.1/schedule) `super-lig`                                                                                                     | Sports             | Global                     |                         |
| [Saudi Pro League](https://www.espn.com/ksa.1/schedule) `saudi-pro-league`                                                                                       | Sports             | Global                     |                         |
| [A-League Men](https://www.espn.com/aus.1/schedule) `a-league`                                                                                                   | Sports             | Global                     |                         |
| [J1 League](https://www.espn.com/jpn.1/schedule) `j-league`                                                                                                      | Sports             | Global                     |                         |
| [Chinese Super League](https://www.espn.com/chn.1/schedule) `chinese-super-league`                                                                               | Sports             | Global                     |                         |
| [Indian Super League](https://www.espn.com/ind.1/schedule) `indian-super-league`                                                                                 | Sports             | Global                     |                         |
| [UEFA Nations League](https://www.espn.com/uefa.nations/schedule) `uefa-nations-league`                                                                          | Sports             | Global                     |                         |
| [AFC Champions League Elite](https://www.espn.com/afc.champions/schedule) `afc-champions-league`                                                                 | Sports             | Global                     |                         |
| [CAF Champions League](https://www.espn.com/caf.champions/schedule) `caf-champions-league`                                                                       | Sports             | Global                     |                         |
| [Six Nations](https://www.espn.com/180659/schedule) `six-nations`                                                                                                | Sports             | Global                     |                         |
| [European Rugby Champions Cup](https://www.espn.com/271937/schedule) `rugby-champions-cup`                                                                       | Sports             | Global                     |                         |
| [Top 14](https://www.espn.com/270559/schedule) `top-14`                                                                                                          | Sports             | Global                     |                         |
| [United Rugby Championship](https://www.espn.com/270557/schedule) `urc`                                                                                          | Sports             | Global                     |                         |
| [Super Rugby Pacific](https://www.espn.com/242041/schedule) `super-rugby`                                                                                        | Sports             | Global                     |                         |
| [Women’s College Hockey](https://www.espn.com/womens-college-hockey/schedule) `womens-college-hockey`                                                            | Sports             | North America              |                         |
| [CFL](https://www.espn.com/cfl/schedule) `cfl`                                                                                                                   | Sports             | North America              |                         |
| [NLL](https://www.espn.com/nll/schedule) `nll`                                                                                                                   | Sports             | North America              |                         |
| [Caribbean Series](https://www.espn.com/caribbean-series/schedule) `caribbean-series`                                                                            | Sports             | North America              |                         |
| [College Baseball](https://www.espn.com/college-baseball/schedule) `college-baseball`                                                                            | Sports             | North America              |                         |
| [World Baseball Classic](https://www.espn.com/world-baseball-classic/schedule) `world-baseball-classic`                                                          | Sports             | North America              |                         |
| [FIBA Basketball](https://www.espn.com/fiba/schedule) `fiba-basketball`                                                                                          | Sports             | North America              |                         |
| [College Field Hockey](https://www.espn.com/womens-college-field-hockey/schedule) `college-field-hockey`                                                         | Sports             | North America              |                         |
| [UFL](https://www.espn.com/ufl/schedule) `ufl`                                                                                                                   | Sports             | North America              |                         |
| [Men’s College Lacrosse](https://www.espn.com/mens-college-lacrosse/schedule) `mens-college-lacrosse`                                                            | Sports             | North America              |                         |
| [Women’s College Lacrosse](https://www.espn.com/womens-college-lacrosse/schedule) `womens-college-lacrosse`                                                      | Sports             | North America              |                         |
| [Premier Lacrosse League](https://www.espn.com/pll/schedule) `pll`                                                                                               | Sports             | North America              |                         |
| [PFL](https://www.espn.com/pfl/schedule) `pfl`                                                                                                                   | Sports             | Global                     |                         |
| [IndyCar](https://www.espn.com/irl/schedule) `indycar`                                                                                                           | Sports             | North America              |                         |
| [NASCAR O’Reilly Series](https://www.espn.com/nascar-secondary/schedule) `nascar-xfinity`                                                                        | Sports             | North America              |                         |
| [NASCAR Truck Series](https://www.espn.com/nascar-truck/schedule) `nascar-trucks`                                                                                | Sports             | North America              |                         |
| [Rugby League](https://www.espn.com/3/schedule) `rugby-league`                                                                                                   | Sports             | Global                     |                         |
| [Rugby World Cup](https://www.espn.com/164205/schedule) `rugby-world-cup`                                                                                        | Sports             | Global                     |                         |
| [The Rugby Championship](https://www.espn.com/244293/schedule) `rugby-championship`                                                                              | Sports             | Global                     |                         |
| [Olympic Rugby Sevens](https://www.espn.com/282/schedule) `rugby-sevens`                                                                                         | Sports             | Global                     |                         |
| [Rugby Test Matches](https://www.espn.com/289234/schedule) `rugby-tests`                                                                                         | Sports             | Global                     |                         |
| [Men’s College Volleyball](https://www.espn.com/mens-college-volleyball/schedule) `mens-college-volleyball`                                                      | Sports             | North America              |                         |
| [College Water Polo](https://www.espn.com/mens-college-water-polo/schedule) `college-water-polo`                                                                 | Sports             | North America              |                         |
| [AFC Asian Cup](https://www.espn.com/afc.asian.cup/schedule) `afc-asian-cup`                                                                                     | Sports             | Global                     |                         |
| [Primera Nacional](https://www.espn.com/arg.2/schedule) `primera-nacional`                                                                                       | Sports             | Global                     |                         |
| [A-League Women](https://www.espn.com/aus.w.1/schedule) `a-league-women`                                                                                         | Sports             | Global                     |                         |
| [Bolivian Primera](https://www.espn.com/bol.1/schedule) `bolivian-primera`                                                                                       | Sports             | Global                     |                         |
| [Brasileirão Série B](https://www.espn.com/bra.2/schedule) `brasileirao-serie-b`                                                                                 | Sports             | Global                     |                         |
| [Copa do Brasil](https://www.espn.com/bra.copa_do_brazil/schedule) `copa-do-brasil`                                                                              | Sports             | Global                     |                         |
| [Chilean Primera](https://www.espn.com/chi.1/schedule) `chilean-primera`                                                                                         | Sports             | Global                     |                         |
| [Colombian Primera A](https://www.espn.com/col.1/schedule) `colombian-primera`                                                                                   | Sports             | Global                     |                         |
| [Concacaf Champions Cup](https://www.espn.com/concacaf.champions/schedule) `concacaf-champions-cup`                                                              | Sports             | Global                     |                         |
| [Gold Cup](https://www.espn.com/concacaf.gold/schedule) `gold-cup`                                                                                               | Sports             | Global                     |                         |
| [Leagues Cup](https://www.espn.com/concacaf.leagues.cup/schedule) `leagues-cup`                                                                                  | Sports             | Global                     |                         |
| [Concacaf Nations League](https://www.espn.com/concacaf.nations.league/schedule) `concacaf-nations-league`                                                       | Sports             | Global                     |                         |
| [Copa Libertadores](https://www.espn.com/conmebol.libertadores/schedule) `copa-libertadores`                                                                     | Sports             | Global                     |                         |
| [Copa Sudamericana](https://www.espn.com/conmebol.sudamericana/schedule) `copa-sudamericana`                                                                     | Sports             | Global                     |                         |
| [Costa Rican Primera](https://www.espn.com/crc.1/schedule) `costa-rican-primera`                                                                                 | Sports             | Global                     |                         |
| [Cypriot First Division](https://www.espn.com/cyp.1/schedule) `cypriot-first-division`                                                                           | Sports             | Global                     |                         |
| [LigaPro Ecuador](https://www.espn.com/ecu.1/schedule) `ligapro-ecuador`                                                                                         | Sports             | Global                     |                         |
| [National League](https://www.espn.com/eng.5/schedule) `national-league`                                                                                         | Sports             | Global                     |                         |
| [Community Shield](https://www.espn.com/eng.charity/schedule) `community-shield`                                                                                 | Sports             | Global                     |                         |
| [EFL Trophy](https://www.espn.com/eng.trophy/schedule) `efl-trophy`                                                                                              | Sports             | Global                     |                         |
| [Supercopa de España](https://www.espn.com/esp.super_cup/schedule) `supercopa-de-espana`                                                                         | Sports             | Global                     |                         |
| [FIFA Club World Cup](https://www.espn.com/fifa.cwc/schedule) `club-world-cup`                                                                                   | Sports             | Global                     |                         |
| [International Friendlies](https://www.espn.com/fifa.friendly/schedule) `international-friendlies`                                                               | Sports             | Global                     |                         |
| [Women’s International Friendlies](https://www.espn.com/fifa.friendly.w/schedule) `womens-international-friendlies`                                              | Sports             | Global                     |                         |
| [Olympic Football](https://www.espn.com/fifa.olympics/schedule) `olympic-football`                                                                               | Sports             | Global                     |                         |
| [World Cup Qualifying: UEFA](https://www.espn.com/fifa.worldq.uefa/schedule) `world-cup-qualifying-uefa`                                                         | Sports             | Global                     |                         |
| [FIFA Women’s World Cup](https://www.espn.com/fifa.wwc/schedule) `womens-world-cup`                                                                              | Sports             | Global                     |                         |
| [Trophée des Champions](https://www.espn.com/fra.super_cup/schedule) `trophee-des-champions`                                                                     | Sports             | Global                     |                         |
| [German Supercup](https://www.espn.com/ger.super_cup/schedule) `german-supercup`                                                                                 | Sports             | Global                     |                         |
| [Guatemalan Liga Nacional](https://www.espn.com/gua.1/schedule) `guatemalan-liga`                                                                                | Sports             | Global                     |                         |
| [Honduran Liga Nacional](https://www.espn.com/hon.1/schedule) `honduran-liga`                                                                                    | Sports             | Global                     |                         |
| [League of Ireland](https://www.espn.com/irl.1/schedule) `league-of-ireland`                                                                                     | Sports             | Global                     |                         |
| [Supercoppa Italiana](https://www.espn.com/ita.super_cup/schedule) `supercoppa-italiana`                                                                         | Sports             | Global                     |                         |
| [Liga de Expansión MX](https://www.espn.com/mex.2/schedule) `liga-de-expansion`                                                                                  | Sports             | Global                     |                         |
| [Malaysia Super League](https://www.espn.com/mys.1/schedule) `malaysia-super-league`                                                                             | Sports             | Global                     |                         |
| [Eerste Divisie](https://www.espn.com/ned.2/schedule) `eerste-divisie`                                                                                           | Sports             | Global                     |                         |
| [KNVB Beker](https://www.espn.com/ned.cup/schedule) `knvb-beker`                                                                                                 | Sports             | Global                     |                         |
| [Nigeria Premier League](https://www.espn.com/nga.1/schedule) `nigeria-premier-league`                                                                           | Sports             | Global                     |                         |
| [NIFL Premiership](https://www.espn.com/nir.1/schedule) `nifl-premiership`                                                                                       | Sports             | Global                     |                         |
| [Eliteserien](https://www.espn.com/nor.1/schedule) `eliteserien`                                                                                                 | Sports             | Global                     |                         |
| [Paraguayan Primera](https://www.espn.com/par.1/schedule) `paraguayan-primera`                                                                                   | Sports             | Global                     |                         |
| [Liga 1 Perú](https://www.espn.com/per.1/schedule) `liga-1-peru`                                                                                                 | Sports             | Global                     |                         |
| [Romanian Liga 1](https://www.espn.com/rou.1/schedule) `superliga-romania`                                                                                       | Sports             | Global                     |                         |
| [South African Premiership](https://www.espn.com/rsa.1/schedule) `psl-south-africa`                                                                              | Sports             | Global                     |                         |
| [Russian Premier League](https://www.espn.com/rus.1/schedule) `russian-premier-league`                                                                           | Sports             | Global                     |                         |
| [Scottish Championship](https://www.espn.com/sco.2/schedule) `scottish-championship`                                                                             | Sports             | Global                     |                         |
| [Scottish League Cup](https://www.espn.com/sco.cis/schedule) `scottish-league-cup`                                                                               | Sports             | Global                     |                         |
| [Scottish Cup](https://www.espn.com/sco.tennents/schedule) `scottish-cup`                                                                                        | Sports             | Global                     |                         |
| [Singapore Premier League](https://www.espn.com/sgp.1/schedule) `singapore-premier-league`                                                                       | Sports             | Global                     |                         |
| [Salvadoran Primera](https://www.espn.com/slv.1/schedule) `salvadoran-primera`                                                                                   | Sports             | Global                     |                         |
| [Allsvenskan](https://www.espn.com/swe.1/schedule) `allsvenskan`                                                                                                 | Sports             | Global                     |                         |
| [Thai League 1](https://www.espn.com/tha.1/schedule) `thai-league`                                                                                               | Sports             | Global                     |                         |
| [UEFA European Championship](https://www.espn.com/uefa.euro/schedule) `euros`                                                                                    | Sports             | Global                     |                         |
| [Conference League Qualifying](https://www.espn.com/uefa.europa.conf_qual/schedule) `conference-league-qualifying`                                               | Sports             | Global                     |                         |
| [Euro Qualifying](https://www.espn.com/uefa.euroq/schedule) `euro-qualifying`                                                                                    | Sports             | Global                     |                         |
| [UEFA Women’s Euro](https://www.espn.com/uefa.weuro/schedule) `womens-euros`                                                                                     | Sports             | Global                     |                         |
| [Uruguayan Primera](https://www.espn.com/uru.1/schedule) `uruguayan-primera`                                                                                     | Sports             | Global                     |                         |
| [U.S. Open Cup](https://www.espn.com/usa.open/schedule) `us-open-cup`                                                                                            | Sports             | Global                     |                         |
| [USL Championship](https://www.espn.com/usa.usl.1/schedule) `usl-championship`                                                                                   | Sports             | Global                     |                         |
| [USL League One](https://www.espn.com/usa.usl.l1/schedule) `usl-league-one`                                                                                      | Sports             | Global                     |                         |
| [Venezuelan Primera](https://www.espn.com/ven.1/schedule) `venezuelan-primera`                                                                                   | Sports             | Global                     |                         |
| [Minor League Baseball](https://www.milb.com/schedule) `minor-league-baseball`                                                                                   | Sports             | North America              |                         |
| [Winter League Baseball](https://www.mlb.com/winter-leagues) `winter-league-baseball`                                                                            | Sports             | Latin America              |                         |

Data belongs to its publishers. Each source links to its terms and documentation.

## License

MIT
