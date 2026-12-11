# CHANGELOG

## `v3.7.0` - 2026-12-09

254 more adapters, bringing the total to 515. Most come from small builders over sources already in use, so each new feed stays a plain adapter.

- Earth & Space: NASA DONKI space weather (coronal mass ejections, geomagnetic storms, interplanetary shocks, solar energetic particles, high-speed streams, radiation belt enhancements and analyst notifications)
- Government & Law:
  - presidential documents, executive orders, final rules and proposed rules, plus Federal Register feeds for 27 agencies (EPA, FDA, FAA, SEC, FCC, IRS, NOAA, the Fed and more)
  - Congress bill activity and nominations (Congress.gov)
  - UK early day motions, bills and petitions
  - public meetings in 42 more places on Legistar, from Denver, Phoenix, Austin, Nashville and Baltimore to LA, Broward and Wake counties
- Culture & Media:
  - most-read articles for 25 more Wikipedia languages
  - on-this-day events, births and deaths from 10 more Wikipedias
  - 16 more Stack Exchange sites (Super User, Server Fault, Ask Ubuntu, Mathematics, MathOverflow, Physics, Cross Validated, TeX and more)
  - Ask HN
- Economy:
  - hourly prices for ether, Solana, XRP, dogecoin, Cardano and litecoin (Kraken)
  - Bank of Canada exchange rates
  - 11 more SEC filing types: passive (13G) stakes, shelf registrations, 6-K reports, final prospectuses, exchange listings, late-filing notices, deregistrations, tender offers, going-private deals, Regulation A and crowdfunding offerings
- Sports: 81 more ESPN leagues and tournaments:
  - football across South and Central America, Scandinavia, Eastern Europe, Africa and Asia
  - continental and international competitions: Libertadores, Sudamericana, Concacaf Champions Cup, Gold Cup, Euros and qualifiers, Asian Cup, Club World Cup, friendlies and super cups
  - college baseball, lacrosse, field hockey, men's volleyball and water polo
  - IndyCar, NASCAR's second and truck series, PFL, UFL, PLL, FIBA, the World Baseball Classic and Caribbean Series
  - rugby league, the Rugby World Cup, the Rugby Championship, test matches and sevens

## `v3.6.0` - 2026-12-09

71 more adapters, bringing the total to 261. A new `arcgis()` helper (like `socrata()`, it only builds a plain adapter) opens up city data published on ArcGIS rather than Socrata, and `socrata()` now takes an `order` for grouped queries.

- Earth & Space: Italian earthquakes (INGV), England flood warnings (Environment Agency)
- Government & Law: FCC consumer complaints, counted by issue
- Health & Safety:
  - police calls in Boise, Boulder and Sacramento, and the Worcester police log
  - crime in Fort Worth, Louisville, Minneapolis and Raleigh
  - fire incidents in Cleveland and Philadelphia
  - Dallas dog bites, UK food alerts
- Cities:
  - 311 in Washington DC, Cleveland and Dallas
  - Austin Animal Center intakes and outcomes
  - Chicago building violations and utility strikes
  - Cincinnati code enforcement
  - food inspections in King County (WA) and Montgomery County (MD)
  - Edmonton parking tickets, counted by offence
- Culture & Media: National Park events, the most-starred new GitHub repos
- Economy:
  - CFPB consumer complaints, counted by product
  - US electricity generation by fuel (EIA)
  - SEC quarterly reports, Form D private placements, proxy statements, merger registrations and delistings
- Sports: 36 more ESPN leagues:
  - women's football: WSL, Women's Champions League, Women's FA Cup
  - EFL League One and Two, Carabao Cup
  - LaLiga 2, Copa del Rey, 2. Bundesliga, DFB-Pokal, Serie B, Coppa Italia, Ligue 2, Coupe de France
  - Belgian, Austrian, Swiss, Danish, Greek, Turkish, Saudi, Australian, Japanese, Chinese and Indian top flights
  - AFC and CAF Champions Leagues, UEFA Nations League
  - rugby: Six Nations, Champions Cup, Top 14, URC, Super Rugby
  - women's college hockey, CFL, NLL

## `v3.5.0` - 2026-12-09

36 more adapters, bringing the total to 190. Again, each one only adds an adapter.

- Earth & Space: air quality in 20 world cities (Open-Meteo), solar flares (NOAA GOES)
- Science & Research: new CVEs (NVD), CISA's known exploited vulnerabilities, GitHub security advisories
- Government & Law:
  - Federal Register rules taking effect and comment periods closing
  - UK written ministerial statements
- Health & Safety:
  - fire and EMS calls in Winnipeg, Montgomery County (MD) and Everett (WA)
  - Bloomington (IN) police calls
  - Austin traffic incidents
  - traffic crashes in Chicago, Austin, San Francisco and Somerville
- Cities:
  - San Francisco eviction notices
  - NYC housing violations and the City Record
  - Calgary building permits
  - Chicago business licenses and food inspections
- Culture & Media: Stack Overflow's top questions, Powerball, Mega Millions, Millionaire for Life, NY Quick Draw and other NY Lottery draws
- Economy:
  - New York Fed reference rates (EFFR, SOFR…)
  - FDIC bank mergers and changes
  - hourly bitcoin price and bitcoin blocks
  - SEC IPO registrations, annual reports and activist (13D) stakes

## `v3.4.0` - 2026-12-09

43 more adapters, bringing the total to 154. As before, each one only adds an adapter.

- Earth & Space:
  - US wildfires and prescribed burns (WFIGS)
  - photographed species sightings worldwide (GBIF)
  - NASA EPIC pictures of the whole Earth
  - daily weather in 20 world cities, and hourly weather in NYC (Open-Meteo)
- Government & Law:
  - public meetings in Seattle, Oakland, San Jose, King County, Boston, Pittsburgh, Milwaukee and Cook County (Legistar)
  - UK House of Lords votes
- Health & Safety:
  - FDA device clearances (510k), device approvals (PMA) and drug approvals
  - WHO Disease Outbreak News
  - crime reports from Washington DC, Boston and Philadelphia, and Philadelphia shootings
- Cities: Boston 311
- Culture & Media: Show HN
- Economy: Treasury deposits and withdrawals by category
- Sports:
  - soccer (ESPN): Liga MX, Brasileirão, Argentine Primera, Eredivisie, Primeira Liga, Scottish Premiership, EFL Championship, FA Cup, UEFA Conference League
  - other ESPN leagues: NBA G League, NBL, men's college hockey, women's college volleyball, AFL, NASCAR Cup, Premiership Rugby
  - minor league and winter league baseball (MLB Stats API)

## `v3.3.0` - 2026-12-09

48 new adapters, bringing the total to 111. Each one only adds an adapter; nothing in the engine changed.

- Earth & Space: National Weather Service alerts, historic earthquakes and tsunamis on this day (NOAA NCEI), Spaceflight News
- Science & Research: bioRxiv and medRxiv preprints
- Government & Law: Federal Register public inspection, Regulations.gov documents, FCC filings (ECFS), GOV.UK publications
- Health & Safety:
  - consumer product recalls (CPSC) and vehicle recalls (NHTSA)
  - police calls from Los Angeles, Seattle, New Orleans, Cincinnati and Kansas City
  - crime reports from Los Angeles, Seattle, Cincinnati, Austin, Baton Rouge, Gainesville, Honolulu, and Montgomery and Prince George's counties in Maryland
- Cities: 311 requests in Kansas City, Edmonton, Calgary and Winnipeg, NYC evictions, San Francisco building permits
- Culture & Media: the US TV schedule and streaming releases (TVmaze), Wikipedia's featured article and picture of the day
- Economy: dollar exchange rates (ECB, via Frankfurter), Treasury daily cash balance
- Sports (ESPN): NWSL, La Liga, Bundesliga, Serie A, Ligue 1, UEFA Europa League, college football, men's and women's college basketball, UFC, Formula 1 sessions

## `v3.2.0` - 2026-12-08

- New map view, alongside the timeline and the list (`v` cycles through all three):
  - every event with coordinates is a point, coloured by source; hover shows what it is, and clicking opens it in the inspector
  - the view fits the points when the map opens or the sources change, including points on both sides of the date line, and stays put when the date changes
  - a strip of hourly counts along the bottom: click an hour, or drag across several, to show only those hours
  - a legend shows how many of each source's events are on the map, flags sources with no locations, and hides or shows a source
  - the map library loads only when the map is opened, and the basemap is OpenFreeMap's free Positron style
- The interface font is now [Inter Tight](https://fonts.google.com/specimen/Inter+Tight). It's self-hosted through `next/font`, so the browser makes no request to Google.
- Removed the month calendar from the sidebar; the date input in the header replaces it. On narrow screens, where the header has no room for it, the date input is at the top of the sources drawer.

## `v3.1.0` - 2026-12-08

- The timeline shows every event again, as in v1. Each event is a tile at its own time. Overlapping tiles cascade like in Google Calendar: each one is offset to the right and drawn over the one before. Busy sources grow into wide walls, and past 20 lanes tiles stack like shingles instead of hiding behind a "+N" count. On screens 640px wide or less, columns use at most 6 lanes, so the widest one fits about one phone screen.
- Denser list view:
  - 26px rows, with each event's first details shown inline (for example magnitude, depth and place)
  - events grouped by hour, with collapsible group headers that show counts, and the current header pinned at the top
  - all-day events go last, and start collapsed when there are more than 20
  - chips to hide or show a source in the list
- Only the tiles near the visible part of the timeline are rendered, so walls of thousands of events stay fast.

## `v3.0.0` - 2026-12-08

A rebuild of the whole project.

- Data sources are now **adapters**: plain JSON definitions made of a request with date variables, an optional jq filter run through [jqp](https://github.com/sighrobot/jqp), and a map of item templates. Adapters can be serialized, are served at `/api/adapters` and can be checked with `npm run check-adapters`.
- 63 adapters across Earth & Space, Government & Law, Health & Safety, Cities, Science & Research, Culture & Media, Economy and Sports.
- Add your own source: paste an adapter, preview it and save it in your browser.
- New timeline:
  - one column per source and an all-day row
  - nearby events grouped into "+N" chips
  - zoom
  - a now line
- New virtualized list view, an event inspector with fields, links and the raw source, a calendar, and a source catalog with search.
- Each source loads on its own, is cached per day and on the CDN, and neighbouring days are prefetched. The app's state is kept in the URL. Keyboard shortcuts.
- Next.js 16, React 19 and TypeScript. Removed moment, lodash and stylus.

## `v2.3.1` - 2020-03-23

- Restore masthead
- Refine data source UI

## `v2.3.0` - 2020-03-22

- Completely new layout and design
- Mobile and progressive web app friendly

## `v2.2.0` - 2020-03-16

- Add schedule layout
- Fetch data source by source
- Deploy with ZEIT Now

## `v2.1.0` - 2020-03-01

- Add calendar (planner) layout
- Add NYC 311 data sources

## `v2.0.2` - 2020-02-02

- Add field getters to data source definitions and remove custom data source components
- Small reskin of new layout
- Add code style tooling
- Remove remaining unused files and deps

## `v2.0.1` - 2020-02-01

- Better mobile support

## `v2.0.0` - 2020-01-31

- Rebuilt with calendar style UI

### New Data Sources

- [OpenCorporates](https://api.opencorporates.com/documentation/API-Reference)
- [We the People - Petitions](https://petitions.whitehouse.gov/developers)
- [Caselaw Access Project](https://case.law/api/)
- [USGS Earthquakes](https://earthquake.usgs.gov/fdsnws/event/1/)
- [NASA/JPL Fireball Data](https://ssd-api.jpl.nasa.gov/doc/fireball.html)

## `v1.0.2` - 2020-01-07

- Clean up and upgrade all dependencies
- Small fixes related to dependency updates

## `v1.0.1` - 2018-06-19

- Externalized all component styles
- Light refactor of calendar counting mechanism

## `v1.0.0` - 2018-05-30

- First release

## `v1.1.0-beta` - 2018-03-17

- First pre-release
