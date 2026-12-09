import type { Adapter, MapSpec } from '@/lib/adapter/types'

const onThisDay = (
  kind: 'events' | 'births' | 'deaths',
  name: string,
  description: string,
): Adapter => ({
  id: `wikipedia-${kind}`,
  name,
  description,
  homepage: 'https://en.wikipedia.org/wiki/Wikipedia:Selected_anniversaries',
  category: 'Culture & Media',
  region: 'Global',
  request: {
    url: `https://en.wikipedia.org/api/rest_v1/feed/onthisday/${kind}/{date:MM}/{date:DD}`,
  },
  // Anniversaries: every year's entry belongs to this calendar day.
  window: 'none',
  map: {
    items: kind,
    id: '{{year}}-{{pages.0.pageid}}',
    title: '{{year}}: {{text}}',
    url: '{{pages.0.content_urls.desktop.page}}',
    image: '{{pages.0.thumbnail.source}}',
    body: '{{pages.0.extract}}',
    fields: { Year: '{{year}}', Article: '{{pages.0.titles.normalized}}' },
  },
})

/** Countries covered by the public holidays adapter (Nager.Date codes). */
const HOLIDAY_COUNTRIES = [
  'US',
  'CA',
  'MX',
  'BR',
  'AR',
  'CO',
  'GB',
  'IE',
  'FR',
  'DE',
  'ES',
  'IT',
  'NL',
  'SE',
  'PL',
  'UA',
  'TR',
  'EG',
  'NG',
  'ZA',
  'JP',
  'KR',
  'CN',
  'PH',
  'ID',
  'AU',
  'NZ',
]

export const culture: Adapter[] = [
  onThisDay(
    'events',
    'On This Day: Events',
    'Historical events on this calendar day, from Wikipedia.',
  ),
  onThisDay(
    'births',
    'On This Day: Births',
    'Notable people born on this calendar day, from Wikipedia.',
  ),
  onThisDay(
    'deaths',
    'On This Day: Deaths',
    'Notable people who died on this calendar day, from Wikipedia.',
  ),
  {
    id: 'wikipedia-most-read',
    name: 'Most-Read Wikipedia Articles',
    description: 'The 50 most viewed English Wikipedia articles of the day.',
    homepage: 'https://wikimedia.org/api/rest_v1/#/Pageviews%20data',
    category: 'Culture & Media',
    region: 'Global',
    request: {
      url: 'https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/{date:YYYY}/{date:MM}/{date:DD}',
    },
    limit: 50,
    notes: 'Available the day after.',
    map: {
      items: 'items.0.articles',
      where: [
        {
          value: '{{article}}',
          notMatches:
            '^(Main_Page|Special:|Wikipedia:|Portal:|File:|Help:|Talk:|-$)',
        },
      ],
      id: '{{article}}',
      title: '{{article|replace:_:" "}}',
      url: 'https://en.wikipedia.org/wiki/{{article|encode}}',
      fields: { Views: '{{views|number}}', Rank: '#{{rank}}' },
    },
  },
  {
    id: 'public-holidays',
    name: 'Public Holidays',
    description: `National public holidays in ${HOLIDAY_COUNTRIES.length} countries, from Nager.Date.`,
    homepage: 'https://date.nager.at/',
    category: 'Culture & Media',
    region: 'Global',
    request: {
      url: HOLIDAY_COUNTRIES.map(
        (c) => `https://date.nager.at/api/v3/PublicHolidays/{date:YYYY}/${c}`,
      ),
    },
    // One response per country: keep today's holidays and merge countries
    // that share one.
    jq: `[.[][] | select(.date == $date)] | group_by(.name) | map({
      name: .[0].name, date: .[0].date,
      localNames: (map(.localName) | unique), countries: (map(.countryCode) | unique),
      types: (map(.types[]) | unique)})`,
    map: {
      id: '{{name}}',
      title: '{{name}}',
      time: '{{date}}',
      url: 'https://en.wikipedia.org/w/index.php?search={{name|encode}}',
      fields: {
        Countries: '{{countries|join}}',
        'Local names': "{{localNames|join:' / '}}",
        Type: '{{types|join}}',
      },
    },
  },
  {
    id: 'wikipedia-holidays',
    name: 'Holidays & Observances',
    description:
      'Holidays and observances on this calendar day, from Wikipedia.',
    homepage: 'https://en.wikipedia.org/wiki/Wikipedia:Selected_anniversaries',
    category: 'Culture & Media',
    region: 'Global',
    request: {
      url: 'https://en.wikipedia.org/api/rest_v1/feed/onthisday/holidays/{date:MM}/{date:DD}',
    },
    window: 'none',
    map: {
      items: 'holidays',
      title: '{{text}}',
      url: '{{pages.0.content_urls.desktop.page}}',
      image: '{{pages.0.thumbnail.source}}',
      body: '{{pages.0.extract}}',
    },
  },
  {
    id: 'hacker-news',
    name: 'Hacker News Front Page',
    description: 'Stories that made the Hacker News front page, via Algolia.',
    homepage: 'https://hn.algolia.com/api',
    category: 'Culture & Media',
    region: 'Global',
    request: {
      url: 'https://hn.algolia.com/api/v1/search',
      params: {
        tags: 'front_page',
        numericFilters: 'created_at_i>={date:unix},created_at_i<{date+1:unix}',
        hitsPerPage: 200,
      },
    },
    map: {
      items: 'hits',
      id: '{{objectID}}',
      title: '{{title}}',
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

const SEC_8K_ITEMS = [
  '1.01=Material agreement',
  '1.02=Agreement terminated',
  '1.03=Bankruptcy',
  '1.05=Cybersecurity incident',
  '2.01=Acquisition or disposition',
  '2.02=Results of operations',
  '2.03=New financial obligation',
  '2.05=Exit or restructuring costs',
  '2.06=Impairment',
  '3.01=Delisting notice',
  '3.02=Unregistered equity sale',
  '3.03=Shareholder rights modified',
  '4.01=Auditor change',
  '4.02=Financials no longer reliable',
  '5.01=Change in control',
  '5.02=Director or officer change',
  '5.03=Bylaws or fiscal year amended',
  '5.07=Shareholder vote',
  '7.01=Regulation FD disclosure',
  '8.01=Other events',
  '9.01=Financial statements and exhibits',
].join(',')

export const economy: Adapter[] = [
  {
    id: 'sec-8k-filings',
    name: 'SEC 8-K Filings',
    description:
      'Current reports filed by public companies on EDGAR: deals, departures, results.',
    homepage: 'https://efts.sec.gov/LATEST/search-index?q=&forms=8-K',
    category: 'Economy',
    region: 'United States',
    request: {
      url: 'https://efts.sec.gov/LATEST/search-index',
      params: {
        q: '',
        dateRange: 'custom',
        startdt: '{date}',
        enddt: '{date}',
        forms: '8-K',
      },
      headers: {
        'user-agent': 'today-in-public-data (https://publicdata.today)',
      },
    },
    notes: 'EDGAR full-text search returns the first 100 filings.',
    map: {
      items: 'hits.hits',
      id: '{{_id}}',
      title:
        '{{_source.display_names.0|before:"(CIK"|trim}}: {{_source.items|lookup:' +
        SEC_8K_ITEMS +
        '|join:"; "}}',
      time: '{{_source.file_date}}',
      url: 'https://www.sec.gov/Archives/edgar/data/{{_source.ciks.0|round}}/{{_source.adsh|replace:-:}}/{{_id|after:":"}}',
      fields: {
        Company: '{{_source.display_names.0}}',
        Items: '{{_source.items|join}}',
        Location: '{{_source.biz_locations|join}}',
        'Period ending': '{{_source.period_ending}}',
      },
    },
  },
  {
    id: 'us-debt',
    name: 'US Public Debt',
    description:
      'Total public debt outstanding, to the penny, from the US Treasury.',
    homepage: 'https://fiscaldata.treasury.gov/datasets/debt-to-the-penny/',
    category: 'Economy',
    region: 'United States',
    request: {
      url: 'https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v2/accounting/od/debt_to_penny',
      params: { filter: 'record_date:eq:{date}' },
    },
    notes: 'Reported on business days.',
    map: {
      items: 'data',
      id: '{{record_date}}',
      title:
        'US public debt: ${{tot_pub_debt_out_amt|div:1000000000000|fixed:3}} trillion',
      time: '{{record_date}}',
      url: 'https://fiscaldata.treasury.gov/datasets/debt-to-the-penny/',
      fields: {
        Total: '${{tot_pub_debt_out_amt|number:2}}',
        'Held by the public': '${{debt_held_public_amt|number:2}}',
        Intragovernmental: '${{intragov_hold_amt|number:2}}',
      },
    },
  },
]

const espnScore: MapSpec['fields'] = {
  Score:
    '{{competitions.0.competitors.1.team.abbreviation}} {{competitions.0.competitors.1.score}} – {{competitions.0.competitors.0.score}} {{competitions.0.competitors.0.team.abbreviation}}',
  Status: '{{status.type.description}}',
  Venue: '{{competitions.0.venue.fullName}}',
  TV: '{{competitions.0.broadcasts|pluck:names|first|join}}',
}

const espn = (
  id: string,
  name: string,
  path: string,
  description: string,
  /** Extra scoreboard params, e.g. `groups` to widen college sports to all of Division I. */
  extra: Record<string, string | number> = {},
): Adapter => ({
  id,
  name,
  description,
  homepage: `https://www.espn.com/${path.split('/')[1]}/schedule`,
  category: 'Sports',
  region: /^(soccer|mma|rugby|racing\/f1)/.test(path)
    ? 'Global'
    : /nbl|australian/.test(path)
      ? 'Australia'
      : 'North America',
  timezone: 'America/New_York',
  request: {
    url: `https://site.api.espn.com/apis/site/v2/sports/${path}/scoreboard`,
    params: { dates: '{date:YYYYMMDD}', limit: 500, ...extra },
  },
  notes: 'Uses ESPN’s public, undocumented scoreboard feed.',
  map: {
    items: 'events',
    id: '{{id}}',
    title: '{{name}}',
    time: '{{date}}',
    url: '{{links.0.href}}',
    fields: espnScore,
  },
})

export const sports: Adapter[] = [
  {
    id: 'mlb',
    name: 'MLB Games',
    description:
      'Major League Baseball games, from the official MLB Stats API.',
    homepage: 'https://statsapi.mlb.com/',
    category: 'Sports',
    region: 'North America',
    timezone: 'America/New_York',
    request: {
      url: 'https://statsapi.mlb.com/api/v1/schedule',
      params: { sportId: 1, date: '{date}' },
    },
    map: {
      items: 'dates.0.games',
      id: '{{gamePk}}',
      title: '{{teams.away.team.name}} at {{teams.home.team.name}}',
      time: '{{gameDate}}',
      url: 'https://www.mlb.com/gameday/{{gamePk}}',
      fields: {
        Score: '{{teams.away.score}} – {{teams.home.score}}',
        Status: '{{status.detailedState}}',
        Venue: '{{venue.name}}',
        Series: '{{seriesDescription}}',
      },
    },
  },
  {
    id: 'nhl',
    name: 'NHL Games',
    description: 'National Hockey League games, from the NHL’s public API.',
    homepage: 'https://www.nhl.com/schedule',
    category: 'Sports',
    region: 'North America',
    timezone: 'America/New_York',
    request: { url: 'https://api-web.nhle.com/v1/schedule/{date}' },
    map: {
      items: 'gameWeek.0.games',
      id: '{{id}}',
      title:
        '{{awayTeam.placeName.default}} {{awayTeam.commonName.default}} at {{homeTeam.placeName.default}} {{homeTeam.commonName.default}}',
      time: '{{startTimeUTC}}',
      url: 'https://www.nhl.com{{gameCenterLink}}',
      fields: {
        Score:
          '{{awayTeam.abbrev}} {{awayTeam.score}} – {{homeTeam.score}} {{homeTeam.abbrev}}',
        Status:
          '{{gameState|lookup:FUT=Scheduled,PRE=Pregame,LIVE=Live,CRIT=Live,FINAL=Final,OFF=Final}}',
        Venue: '{{venue.default}}',
      },
    },
  },
  espn(
    'nba',
    'NBA Games',
    'basketball/nba',
    'National Basketball Association games.',
  ),
  espn(
    'wnba',
    'WNBA Games',
    'basketball/wnba',
    'Women’s National Basketball Association games.',
  ),
  espn('nfl', 'NFL Games', 'football/nfl', 'National Football League games.'),
  espn(
    'premier-league',
    'Premier League',
    'soccer/eng.1',
    'English Premier League matches.',
  ),
  espn(
    'champions-league',
    'UEFA Champions League',
    'soccer/uefa.champions',
    'UEFA Champions League matches.',
  ),
  espn('mls', 'MLS', 'soccer/usa.1', 'Major League Soccer matches.'),
  espn(
    'nwsl',
    'NWSL',
    'soccer/usa.nwsl',
    'National Women’s Soccer League matches.',
  ),
  espn('la-liga', 'La Liga', 'soccer/esp.1', 'Spanish LaLiga matches.'),
  espn(
    'bundesliga',
    'Bundesliga',
    'soccer/ger.1',
    'German Bundesliga matches.',
  ),
  espn('serie-a', 'Serie A', 'soccer/ita.1', 'Italian Serie A matches.'),
  espn('ligue-1', 'Ligue 1', 'soccer/fra.1', 'French Ligue 1 matches.'),
  espn(
    'europa-league',
    'UEFA Europa League',
    'soccer/uefa.europa',
    'UEFA Europa League matches.',
  ),
  espn(
    'college-football',
    'College Football',
    'football/college-football',
    'NCAA Division I FBS college football games.',
    { groups: 80 },
  ),
  espn(
    'mens-college-basketball',
    'Men’s College Basketball',
    'basketball/mens-college-basketball',
    'NCAA Division I men’s basketball games.',
    { groups: 50 },
  ),
  espn(
    'womens-college-basketball',
    'Women’s College Basketball',
    'basketball/womens-college-basketball',
    'NCAA Division I women’s basketball games.',
    { groups: 50 },
  ),
  espn('ufc', 'UFC Events', 'mma/ufc', 'Ultimate Fighting Championship cards.'),
  {
    ...espn(
      'formula-1',
      'Formula 1',
      'racing/f1',
      'Formula 1 practice, qualifying, sprint and race sessions.',
    ),
    // One event per Grand Prix weekend; each session is a "competition".
    jq: '[.events[] as $e | $e.competitions[] | {id, date, gp: $e.name, session: (.type.abbreviation // .type.text), circuit: .venue.fullName, status: .status.type.description, winner: ([.competitors[]? | select(.order == 1) | .athlete.displayName][0]), link: $e.links[0].href}]',
    map: {
      id: '{{id}}',
      title: '{{gp}}: {{session}}',
      time: '{{date}}',
      url: '{{link}}',
      fields: {
        Circuit: '{{circuit}}',
        Status: '{{status}}',
        Leader: '{{winner}}',
      },
    },
  },
  espn('liga-mx', 'Liga MX', 'soccer/mex.1', 'Mexican Liga MX matches.'),
  espn(
    'brasileirao',
    'Brasileirão',
    'soccer/bra.1',
    'Brazilian Série A matches.',
  ),
  espn(
    'argentina-primera',
    'Argentine Primera División',
    'soccer/arg.1',
    'Argentine top-flight matches.',
  ),
  espn('eredivisie', 'Eredivisie', 'soccer/ned.1', 'Dutch Eredivisie matches.'),
  espn(
    'primeira-liga',
    'Primeira Liga',
    'soccer/por.1',
    'Portuguese Primeira Liga matches.',
  ),
  espn(
    'scottish-premiership',
    'Scottish Premiership',
    'soccer/sco.1',
    'Scottish Premiership matches.',
  ),
  espn(
    'efl-championship',
    'EFL Championship',
    'soccer/eng.2',
    'English Championship matches.',
  ),
  espn('fa-cup', 'FA Cup', 'soccer/eng.fa', 'English FA Cup matches.'),
  espn(
    'conference-league',
    'UEFA Conference League',
    'soccer/uefa.europa.conf',
    'UEFA Conference League matches.',
  ),
  espn(
    'g-league',
    'NBA G League',
    'basketball/nba-development',
    'NBA G League games.',
  ),
  espn(
    'nbl',
    'NBL (Australia)',
    'basketball/nbl',
    'Australian National Basketball League games.',
  ),
  espn(
    'mens-college-hockey',
    'Men’s College Hockey',
    'hockey/mens-college-hockey',
    'NCAA Division I men’s hockey games.',
  ),
  espn(
    'womens-college-volleyball',
    'Women’s College Volleyball',
    'volleyball/womens-college-volleyball',
    'NCAA Division I women’s volleyball matches.',
  ),
  espn(
    'afl',
    'AFL',
    'australian-football/afl',
    'Australian Football League matches.',
  ),
  espn(
    'nascar-cup',
    'NASCAR Cup Series',
    'racing/nascar-premier',
    'NASCAR Cup Series races.',
  ),
  espn(
    'premiership-rugby',
    'Premiership Rugby',
    'rugby/267979',
    'English Premiership Rugby matches.',
  ),
  espn(
    'wsl',
    'Women’s Super League',
    'soccer/eng.w.1',
    'English Women’s Super League matches.',
  ),
  espn(
    'womens-champions-league',
    'UEFA Women’s Champions League',
    'soccer/uefa.wchampions',
    'UEFA Women’s Champions League matches.',
  ),
  espn(
    'womens-fa-cup',
    'Women’s FA Cup',
    'soccer/eng.w.fa',
    'English Women’s FA Cup matches.',
  ),
  espn(
    'league-one',
    'EFL League One',
    'soccer/eng.3',
    'English League One matches.',
  ),
  espn(
    'league-two',
    'EFL League Two',
    'soccer/eng.4',
    'English League Two matches.',
  ),
  espn(
    'carabao-cup',
    'Carabao Cup',
    'soccer/eng.league_cup',
    'English League Cup matches.',
  ),
  espn(
    'laliga-2',
    'LaLiga 2',
    'soccer/esp.2',
    'Spanish second-division matches.',
  ),
  espn(
    'copa-del-rey',
    'Copa del Rey',
    'soccer/esp.copa_del_rey',
    'Spanish Copa del Rey matches.',
  ),
  espn(
    '2-bundesliga',
    '2. Bundesliga',
    'soccer/ger.2',
    'German second-division matches.',
  ),
  espn('dfb-pokal', 'DFB-Pokal', 'soccer/ger.dfb_pokal', 'German Cup matches.'),
  espn(
    'serie-b',
    'Serie B',
    'soccer/ita.2',
    'Italian second-division matches.',
  ),
  espn(
    'coppa-italia',
    'Coppa Italia',
    'soccer/ita.coppa_italia',
    'Italian Cup matches.',
  ),
  espn('ligue-2', 'Ligue 2', 'soccer/fra.2', 'French second-division matches.'),
  espn(
    'coupe-de-france',
    'Coupe de France',
    'soccer/fra.coupe_de_france',
    'French Cup matches.',
  ),
  espn(
    'belgian-pro-league',
    'Belgian Pro League',
    'soccer/bel.1',
    'Belgian top-flight matches.',
  ),
  espn(
    'austrian-bundesliga',
    'Austrian Bundesliga',
    'soccer/aut.1',
    'Austrian top-flight matches.',
  ),
  espn(
    'swiss-super-league',
    'Swiss Super League',
    'soccer/sui.1',
    'Swiss top-flight matches.',
  ),
  espn(
    'danish-superliga',
    'Danish Superliga',
    'soccer/den.1',
    'Danish top-flight matches.',
  ),
  espn(
    'greek-super-league',
    'Greek Super League',
    'soccer/gre.1',
    'Greek top-flight matches.',
  ),
  espn('super-lig', 'Süper Lig', 'soccer/tur.1', 'Turkish top-flight matches.'),
  espn(
    'saudi-pro-league',
    'Saudi Pro League',
    'soccer/ksa.1',
    'Saudi top-flight matches.',
  ),
  espn(
    'a-league',
    'A-League Men',
    'soccer/aus.1',
    'Australian A-League Men matches.',
  ),
  espn('j-league', 'J1 League', 'soccer/jpn.1', 'Japanese top-flight matches.'),
  espn(
    'chinese-super-league',
    'Chinese Super League',
    'soccer/chn.1',
    'Chinese top-flight matches.',
  ),
  espn(
    'indian-super-league',
    'Indian Super League',
    'soccer/ind.1',
    'Indian top-flight matches.',
  ),
  espn(
    'uefa-nations-league',
    'UEFA Nations League',
    'soccer/uefa.nations',
    'UEFA Nations League internationals.',
  ),
  espn(
    'afc-champions-league',
    'AFC Champions League Elite',
    'soccer/afc.champions',
    'Asia’s top club competition.',
  ),
  espn(
    'caf-champions-league',
    'CAF Champions League',
    'soccer/caf.champions',
    'Africa’s top club competition.',
  ),
  espn(
    'six-nations',
    'Six Nations',
    'rugby/180659',
    'Six Nations rugby internationals.',
  ),
  espn(
    'rugby-champions-cup',
    'European Rugby Champions Cup',
    'rugby/271937',
    'Europe’s top club rugby competition.',
  ),
  espn('top-14', 'Top 14', 'rugby/270559', 'French Top 14 rugby matches.'),
  espn(
    'urc',
    'United Rugby Championship',
    'rugby/270557',
    'United Rugby Championship matches.',
  ),
  espn(
    'super-rugby',
    'Super Rugby Pacific',
    'rugby/242041',
    'Super Rugby Pacific matches.',
  ),
  espn(
    'womens-college-hockey',
    'Women’s College Hockey',
    'hockey/womens-college-hockey',
    'NCAA women’s ice hockey games.',
  ),
  espn('cfl', 'CFL', 'football/cfl', 'Canadian Football League games.'),
  espn('nll', 'NLL', 'lacrosse/nll', 'National Lacrosse League games.'),
  {
    id: 'minor-league-baseball',
    name: 'Minor League Baseball',
    description:
      'Triple-A, Double-A, High-A and Single-A games, from the MLB Stats API.',
    homepage: 'https://www.milb.com/schedule',
    category: 'Sports',
    region: 'North America',
    timezone: 'America/New_York',
    request: {
      url: 'https://statsapi.mlb.com/api/v1/schedule?sportId=11&sportId=12&sportId=13&sportId=14',
      params: { date: '{date}', hydrate: 'league' },
    },
    map: {
      items: 'dates.0.games',
      id: '{{gamePk}}',
      title: '{{teams.away.team.name}} at {{teams.home.team.name}}',
      time: '{{gameDate}}',
      url: 'https://www.milb.com/gameday/{{gamePk}}',
      fields: {
        Score: '{{teams.away.score}} – {{teams.home.score}}',
        Status: '{{status.detailedState}}',
        League: '{{teams.home.team.league.name}}',
        Venue: '{{venue.name}}',
      },
    },
  },
  {
    id: 'winter-league-baseball',
    name: 'Winter League Baseball',
    description:
      'Caribbean and Latin American winter league games, from the MLB Stats API.',
    homepage: 'https://www.mlb.com/winter-leagues',
    category: 'Sports',
    region: 'Latin America',
    timezone: 'America/New_York',
    request: {
      url: 'https://statsapi.mlb.com/api/v1/schedule',
      params: { sportId: 17, date: '{date}', hydrate: 'league' },
    },
    map: {
      items: 'dates.0.games',
      id: '{{gamePk}}',
      title: '{{teams.away.team.name}} at {{teams.home.team.name}}',
      time: '{{gameDate}}',
      fields: {
        Score: '{{teams.away.score}} – {{teams.home.score}}',
        Status: '{{status.detailedState}}',
        League: '{{teams.home.team.league.name}}',
        Venue: '{{venue.name}}',
      },
    },
  },
]
