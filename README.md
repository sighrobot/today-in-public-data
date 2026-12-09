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
| [bioRxiv Preprints](https://api.biorxiv.org/) `biorxiv`                                                                                                          | Science & Research | Global                     | jq                      |
| [medRxiv Preprints](https://api.biorxiv.org/) `medrxiv`                                                                                                          | Science & Research | Global                     | jq                      |
| [New CVEs](https://nvd.nist.gov/developers/vulnerabilities) `nvd-cves`                                                                                           | Science & Research | Global                     |                         |
| [Known Exploited Vulnerabilities](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) `cisa-kev`                                                       | Science & Research | Global                     | jq                      |
| [GitHub Security Advisories](https://github.com/advisories) `github-advisories`                                                                                  | Science & Research | Global                     |                         |
| [Federal Register](https://www.federalregister.gov/developers/documentation/api/v1) `federal-register`                                                           | Government & Law   | United States              |                         |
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
| [Seattle Public Meetings](https://seattle.legistar.com/Calendar.aspx) `seattle-meetings`                                                                         | Government & Law   | Seattle                    |                         |
| [Oakland Public Meetings](https://oakland.legistar.com/Calendar.aspx) `oakland-meetings`                                                                         | Government & Law   | Oakland                    |                         |
| [San Jose Public Meetings](https://sanjose.legistar.com/Calendar.aspx) `sanjose-meetings`                                                                        | Government & Law   | San Jose                   |                         |
| [King County Public Meetings](https://kingcounty.legistar.com/Calendar.aspx) `kingcounty-meetings`                                                               | Government & Law   | King County, WA            |                         |
| [Boston Public Meetings](https://boston.legistar.com/Calendar.aspx) `boston-meetings`                                                                            | Government & Law   | Boston                     |                         |
| [Pittsburgh Public Meetings](https://pittsburgh.legistar.com/Calendar.aspx) `pittsburgh-meetings`                                                                | Government & Law   | Pittsburgh                 |                         |
| [Milwaukee Public Meetings](https://milwaukee.legistar.com/Calendar.aspx) `milwaukee-meetings`                                                                   | Government & Law   | Milwaukee                  |                         |
| [Cook County Public Meetings](https://cook-county.legistar.com/Calendar.aspx) `cook-county-meetings`                                                             | Government & Law   | Cook County, IL            |                         |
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
| [Most-Read Wikipedia Articles](https://wikimedia.org/api/rest_v1/#/Pageviews%20data) `wikipedia-most-read`                                                       | Culture & Media    | Global                     |                         |
| [Public Holidays](https://date.nager.at/) `public-holidays`                                                                                                      | Culture & Media    | Global                     | jq                      |
| [Holidays & Observances](https://en.wikipedia.org/wiki/Wikipedia:Selected_anniversaries) `wikipedia-holidays`                                                    | Culture & Media    | Global                     |                         |
| [Hacker News Front Page](https://hn.algolia.com/api) `hacker-news`                                                                                               | Culture & Media    | Global                     |                         |
| [TV Schedule](https://www.tvmaze.com/api) `tv-schedule`                                                                                                          | Culture & Media    | United States              |                         |
| [Streaming Releases](https://www.tvmaze.com/api) `streaming-premieres`                                                                                           | Culture & Media    | United States              |                         |
| [Wikipedia Featured Content](https://en.wikipedia.org/wiki/Main_Page) `wikipedia-featured`                                                                       | Culture & Media    | Global                     | jq                      |
| [Show HN](https://news.ycombinator.com/show) `show-hn`                                                                                                           | Culture & Media    | Global                     |                         |
| [Stack Overflow Questions](https://stackoverflow.com/questions) `stack-overflow`                                                                                 | Culture & Media    | Global                     |                         |
| [Powerball](https://data.ny.gov/d/d6yy-54nr) `powerball`                                                                                                         | Culture & Media    | United States              |                         |
| [Mega Millions](https://data.ny.gov/d/5xaw-6ayf) `mega-millions`                                                                                                 | Culture & Media    | United States              |                         |
| [Millionaire for Life](https://data.ny.gov/d/a4w9-a3tp) `millionaire-for-life`                                                                                   | Culture & Media    | United States              |                         |
| [NY Quick Draw](https://data.ny.gov/d/7sqk-ycpk) `ny-quick-draw`                                                                                                 | Culture & Media    | New York                   |                         |
| [NY Lottery Draws](https://data.ny.gov/browse?q=lottery) `ny-lottery`                                                                                            | Culture & Media    | New York                   | jq                      |
| [National Park Events](https://www.nps.gov/planyourvisit/calendar.htm) `nps-events`                                                                              | Culture & Media    | United States              | key: `DATA_GOV_API_KEY` |
| [New GitHub Repos](https://github.com/search?q=stars%3A%3E10&type=repositories) `github-new-repos`                                                               | Culture & Media    | Global                     |                         |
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
| [CFPB Consumer Complaints](https://www.consumerfinance.gov/data-research/consumer-complaints/) `cfpb-complaints`                                                 | Economy            | United States              | jq                      |
| [US Electricity Generation](https://www.eia.gov/electricity/gridmonitor/) `us-power-generation`                                                                  | Economy            | United States              | jq, key: `EIA_API_KEY`  |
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
| [Minor League Baseball](https://www.milb.com/schedule) `minor-league-baseball`                                                                                   | Sports             | North America              |                         |
| [Winter League Baseball](https://www.mlb.com/winter-leagues) `winter-league-baseball`                                                                            | Sports             | Latin America              |                         |

Data belongs to its publishers. Each source links to its terms and documentation.

## License

MIT
