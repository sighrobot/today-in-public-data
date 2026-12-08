import type { Adapter } from '@/lib/adapter/types'

export const earthSpace: Adapter[] = [
  {
    id: 'usgs-earthquakes',
    name: 'USGS Earthquakes',
    description: 'Every earthquake in the USGS ComCat catalog, worldwide.',
    homepage: 'https://earthquake.usgs.gov/fdsnws/event/1/',
    category: 'Earth & Space',
    region: 'Global',
    request: {
      url: 'https://earthquake.usgs.gov/fdsnws/event/1/query',
      params: {
        format: 'geojson',
        starttime: '{date}',
        endtime: '{date+1}',
        orderby: 'time-asc',
      },
    },
    map: {
      items: 'features',
      id: '{{id}}',
      title: '{{properties.title}}',
      time: '{{properties.time}}',
      url: '{{properties.url}}',
      fields: {
        Magnitude: '{{properties.mag|fixed:1}} {{properties.magType}}',
        Depth: '{{geometry.coordinates.2|fixed:1|suffix:" km"}}',
        Place: '{{properties.place}}',
        'Felt reports': '{{properties.felt}}',
        'PAGER alert': '{{properties.alert|capitalize}}',
        'Tsunami flag': '{{properties.tsunami|yesno}}',
        Status: '{{properties.status|capitalize}}',
      },
      lat: '{{geometry.coordinates.1}}',
      lon: '{{geometry.coordinates.0}}',
    },
  },
  {
    id: 'emsc-earthquakes',
    name: 'EMSC Earthquakes',
    description:
      'Earthquakes reported to the European-Mediterranean Seismological Centre.',
    homepage: 'https://www.seismicportal.eu/fdsn-wsevent.html',
    category: 'Earth & Space',
    region: 'Global',
    request: {
      url: 'https://www.seismicportal.eu/fdsnws/event/1/query',
      params: {
        format: 'json',
        start: '{date}',
        end: '{date+1}',
        limit: 2000,
        orderby: 'time-asc',
      },
    },
    map: {
      items: 'features',
      id: '{{id}}',
      title: 'M {{properties.mag|fixed:1}} – {{properties.flynn_region|title}}',
      time: '{{properties.time}}',
      url: 'https://www.seismicportal.eu/eventdetails.html?unid={{properties.unid}}',
      fields: {
        Magnitude: '{{properties.mag|fixed:1}} {{properties.magtype}}',
        Depth: '{{properties.depth|fixed:1|suffix:" km"}}',
        Region: '{{properties.flynn_region|title}}',
        Authority: '{{properties.auth}}',
      },
      lat: '{{properties.lat}}',
      lon: '{{properties.lon}}',
    },
  },
  {
    id: 'jpl-close-approaches',
    name: 'Asteroid Close Approaches',
    description:
      'Asteroids and comets passing within 0.2 au of Earth, from NASA/JPL.',
    homepage: 'https://ssd-api.jpl.nasa.gov/doc/cad.html',
    category: 'Earth & Space',
    region: 'Space',
    request: {
      url: 'https://ssd-api.jpl.nasa.gov/cad.api',
      params: {
        'date-min': '{date}',
        'date-max': '{date+1}',
        'dist-max': '0.2',
        sort: 'date',
      },
    },
    // Rows are arrays in the order of the response's `fields`: des, orbit_id,
    // jd, cd, dist, dist_min, dist_max, v_rel, v_inf, t_sigma_f, h.
    map: {
      items: 'data',
      id: '{{0}}',
      title:
        '{{0}} passes {{4|mul:389.17|number:1}} lunar distances from Earth',
      time: '{{3}}',
      url: 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr={{0|encode}}',
      fields: {
        Distance: '{{4|mul:149597870.7|number:0}} km',
        'Relative velocity': '{{7|number:2}} km/s',
        'Absolute magnitude (H)': '{{10}}',
        'Time uncertainty': '{{9}}',
      },
    },
  },
  {
    id: 'jpl-fireballs',
    name: 'Fireballs',
    description:
      'Bright meteors detected by US government sensors, from NASA/JPL.',
    homepage: 'https://ssd-api.jpl.nasa.gov/doc/fireball.html',
    category: 'Earth & Space',
    region: 'Global',
    request: {
      url: 'https://ssd-api.jpl.nasa.gov/fireball.api',
      params: { 'date-min': '{date}', 'date-max': '{date+1}' },
    },
    // Zip each row with the field names and sign the coordinates by hemisphere.
    jq: `.fields as $f | [.data[]? | [$f, .] | transpose | map({(.[0]): .[1]}) | add
      | .lat = (if .lat == null then null elif .["lat-dir"] == "S" then -(.lat | tonumber) else (.lat | tonumber) end)
      | .lon = (if .lon == null then null elif .["lon-dir"] == "W" then -(.lon | tonumber) else (.lon | tonumber) end)]`,
    notes: 'Fireballs are rare: most days have none.',
    map: {
      id: '{{date}}',
      title: 'Fireball: {{energy}} × 10¹⁰ J radiated',
      time: '{{date}}',
      fields: {
        'Impact energy': '{{impact-e|suffix:" kt"}}',
        Altitude: '{{alt|suffix:" km"}}',
        Velocity: '{{vel|suffix:" km/s"}}',
      },
      lat: '{{lat}}',
      lon: '{{lon}}',
    },
  },
  {
    id: 'nasa-eonet',
    name: 'NASA Natural Events (EONET)',
    description:
      'Wildfires, storms, volcanoes, icebergs and other natural events tracked by NASA.',
    homepage: 'https://eonet.gsfc.nasa.gov/',
    category: 'Earth & Space',
    region: 'Global',
    request: {
      url: 'https://eonet.gsfc.nasa.gov/api/v3/events',
      params: { start: '{date}', end: '{date}', status: 'all' },
    },
    // An event carries one geometry per observation; keep the ones on $date.
    jq: `[.events[] as $e | $e.geometry[] | select(.date[:10] == $date) | {
      id: ($e.id + "@" + .date), title: $e.title, time: .date,
      category: ($e.categories | map(.title) | join(", ")),
      link: ($e.sources[0].url // $e.link),
      magnitude: (if .magnitudeValue then "\\(.magnitudeValue) \\(.magnitudeUnit)" else null end),
      closed: $e.closed,
      lat: (if .type == "Point" then .coordinates[1] else null end),
      lon: (if .type == "Point" then .coordinates[0] else null end)}]`,
    map: {
      id: '{{id}}',
      title: '{{title}}',
      time: '{{time}}',
      url: '{{link}}',
      fields: {
        Category: '{{category}}',
        Magnitude: '{{magnitude}}',
        Closed: '{{closed|slice:0:10}}',
      },
      lat: '{{lat}}',
      lon: '{{lon}}',
    },
  },
  {
    id: 'rocket-launches',
    name: 'Rocket Launches',
    description:
      'Orbital launches worldwide, from The Space Devs’ Launch Library 2.',
    homepage: 'https://thespacedevs.com/llapi',
    category: 'Earth & Space',
    region: 'Global',
    request: {
      url: 'https://ll.thespacedevs.com/2.3.0/launches/',
      params: {
        net__gte: '{date}T00:00:00Z',
        net__lt: '{date+1}T00:00:00Z',
        mode: 'normal',
        limit: 100,
        ordering: 'net',
      },
    },
    notes: 'The free API allows 15 requests an hour, so responses are cached.',
    map: {
      items: 'results',
      id: '{{id}}',
      title: '{{name}}',
      time: '{{net}}',
      end: '{{window_end}}',
      url: 'https://www.google.com/search?q={{name|encode}}+launch',
      image: '{{image.thumbnail_url ?? image.image_url}}',
      body: '{{mission.description}}',
      fields: {
        Status: '{{status.name}}',
        Provider: '{{launch_service_provider.name}}',
        Rocket: '{{rocket.configuration.full_name}}',
        Orbit: '{{mission.orbit.name}}',
        Pad: '{{pad.name}}{{pad.location.name|prefix:", "}}',
        'Time precision': '{{net_precision.name}}',
      },
      lat: '{{pad.latitude}}',
      lon: '{{pad.longitude}}',
    },
  },
  {
    id: 'moon-phases',
    name: 'Moon Phases',
    description:
      'New, first quarter, full and last quarter moons, from the US Naval Observatory.',
    homepage: 'https://aa.usno.navy.mil/data/api',
    category: 'Earth & Space',
    region: 'Global',
    request: {
      url: 'https://aa.usno.navy.mil/api/moon/phases/date',
      params: { date: '{date}', nump: 1 },
    },
    map: {
      items: 'phasedata',
      title: '{{phase}}',
      time: '{{year}}-{{month|pad}}-{{day|pad}}T{{time}}Z',
      url: 'https://aa.usno.navy.mil/data/MoonPhases',
    },
  },
  {
    id: 'sun-moon-nyc',
    name: 'Sunrise, Sunset & Moon (NYC)',
    description:
      'Twilight, sun and moon rise, transit and set times over New York City.',
    homepage: 'https://aa.usno.navy.mil/data/api',
    category: 'Earth & Space',
    region: 'New York City',
    request: {
      url: 'https://aa.usno.navy.mil/api/rstt/oneday',
      params: { date: '{date}', coords: '40.7128,-74.0060', tz: 0 },
    },
    // The response splits sun and moon events into two lists; merge them.
    jq: `def name($b): if $b == "Sun"
        then {"Rise": "Sunrise", "Set": "Sunset", "Upper Transit": "Solar noon",
              "Begin Civil Twilight": "Dawn (civil twilight begins)",
              "End Civil Twilight": "Dusk (civil twilight ends)"}[.]
        else {"Rise": "Moonrise", "Set": "Moonset", "Upper Transit": "Moon at its highest"}[.] end
        // "\\($b): \\(.)";
      .properties.data as $d
      | [($d.sundata[]? | {body: "Sun", title: (.phen | name("Sun")), time}),
         ($d.moondata[]? | {body: "Moon", title: (.phen | name("Moon")), time})]
      | map(. + {phase: $d.curphase, illumination: $d.fracillum})`,
    map: {
      id: '{{title}}',
      title: '{{title}}',
      time: '{{@date}}T{{time}}Z',
      url: 'https://aa.usno.navy.mil/data/RS_OneDay',
      fields: {
        'Moon phase': '{{phase}}',
        'Moon illuminated': '{{illumination}}',
      },
    },
  },
  {
    id: 'nyc-tides',
    name: 'Tides at The Battery (NYC)',
    description:
      'Predicted high and low tides at NOAA station 8518750, The Battery.',
    homepage:
      'https://tidesandcurrents.noaa.gov/noaatidepredictions.html?id=8518750',
    category: 'Earth & Space',
    region: 'New York City',
    request: {
      url: 'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter',
      params: {
        product: 'predictions',
        interval: 'hilo',
        begin_date: '{date-1:YYYYMMDD}',
        end_date: '{date+1:YYYYMMDD}',
        station: '8518750',
        datum: 'MLLW',
        units: 'english',
        time_zone: 'lst_ldt',
        format: 'json',
        application: 'today-in-public-data',
      },
    },
    timezone: 'America/New_York',
    map: {
      items: 'predictions',
      id: '{{t}}',
      title: '{{type|lookup:H=High tide,L=Low tide}} ({{v|fixed:1}} ft)',
      time: '{{t}}',
      url: 'https://tidesandcurrents.noaa.gov/noaatidepredictions.html?id=8518750',
      fields: { Height: '{{v|fixed:2}} ft above MLLW' },
    },
  },
  {
    id: 'spc-storm-reports',
    name: 'Severe Storm Reports',
    description:
      'Tornado, hail and damaging wind reports from NOAA’s Storm Prediction Center.',
    homepage: 'https://www.spc.noaa.gov/climo/reports/',
    category: 'Earth & Space',
    region: 'United States',
    request: {
      url: [
        'https://www.spc.noaa.gov/climo/reports/{date:YYMMDD}_rpts_filtered_torn.csv',
        'https://www.spc.noaa.gov/climo/reports/{date:YYMMDD}_rpts_filtered_hail.csv',
        'https://www.spc.noaa.gov/climo/reports/{date:YYMMDD}_rpts_filtered_wind.csv',
      ],
      format: 'csv',
    },
    // Three CSV files, one per hazard. SPC days run 12Z to 12Z, so reports
    // before 1200 UTC belong to the next calendar day.
    jq: `($date | strptime("%Y-%m-%d") | mktime) as $t
      | (($t + 86400) | strftime("%Y-%m-%d")) as $next
      | ($date | gsub("-"; "") | .[2:]) as $yymmdd
      | [(.[0][]? | . + {kind: "Tornado", magnitude: (if .F_Scale == "UNK" then null else .F_Scale end)}),
         (.[1][]? | . + {kind: "Hail", magnitude: ((.Size | tonumber? // null) | if . then "\\(. / 100) in" else null end)}),
         (.[2][]? | . + {kind: "Wind", magnitude: (if .Speed == "UNK" then null else "\\(.Speed) mph" end)})]
      | map(. + {
          time: ((if (.Time | tonumber) < 1200 then $next else $date end) + "T" + .Time[0:2] + ":" + .Time[2:4] + ":00Z"),
          link: "https://www.spc.noaa.gov/climo/reports/\\($yymmdd)_rpts.html"})`,
    window: 'none',
    notes:
      'Reports run from 12:00 UTC on this date to 12:00 UTC the next. Preliminary data.',
    map: {
      id: '{{kind}}-{{Time}}-{{Lat}}-{{Lon}}',
      title:
        '{{kind}}{{magnitude|prefix:" ("|suffix:")"}}: {{Location}}, {{State}}',
      time: '{{time}}',
      url: '{{link}}',
      body: '{{Comments}}',
      fields: {
        Hazard: '{{kind}}',
        Magnitude: '{{magnitude}}',
        County: '{{County}}',
        State: '{{State}}',
      },
      lat: '{{Lat}}',
      lon: '{{Lon}}',
    },
  },
  {
    id: 'inaturalist',
    name: 'iNaturalist Observations',
    description: 'Research-grade wildlife sightings, most-voted first.',
    homepage: 'https://www.inaturalist.org/observations',
    category: 'Earth & Space',
    region: 'Global',
    request: {
      url: 'https://api.inaturalist.org/v1/observations',
      params: {
        d1: '{date}',
        d2: '{date}',
        quality_grade: 'research',
        photos: 'true',
        order_by: 'votes',
        per_page: 100,
      },
    },
    // Observation dates are local to the observer, so keep every result.
    window: 'none',
    map: {
      items: 'results',
      id: '{{id}}',
      title:
        '{{taxon.preferred_common_name ?? taxon.name ?? species_guess|capitalize}}',
      time: '{{time_observed_at ?? observed_on}}',
      url: '{{uri}}',
      image: '{{photos.0.url|replace:square:medium}}',
      fields: {
        'Scientific name': '{{taxon.name}}',
        Group: '{{taxon.iconic_taxon_name}}',
        Place: '{{place_guess}}',
        Observer: '{{user.login}}',
      },
      lat: '{{geojson.coordinates.1}}',
      lon: '{{geojson.coordinates.0}}',
    },
  },
]
