import { describe, expect, it } from 'vitest'
import { parseCsv } from './csv'
import {
  addDays,
  formatDate,
  interpolateVars,
  isDateString,
  startOfDay,
  zonedTimeToUtc,
} from './dates'
import { buildUrl, jqpRequestUrl, mapResponse, runAdapter } from './run'
import { getPath, render } from './template'
import { parseTime } from './time'
import type { Adapter } from './types'
import { validateAdapter } from './validate'

const base: Adapter = {
  id: 'test',
  name: 'Test',
  description: 'A test adapter',
  homepage: 'https://example.com',
  category: 'Earth & Space',
  region: 'Global',
  request: {
    url: 'https://example.com/api',
    params: { start: '{date}', end: '{date+1}' },
  },
  map: { items: 'items', title: '{{name}}', time: '{{t}}' },
}

describe('dates', () => {
  it('does calendar arithmetic across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29')
  })

  it('validates date strings', () => {
    expect(isDateString('2026-12-08')).toBe(true)
    expect(isDateString('2026-02-30')).toBe(false)
    expect(isDateString('20261208')).toBe(false)
  })

  it('formats dates with tokens and keywords', () => {
    expect(formatDate('2026-03-07', 'YYYYMMDD')).toBe('20260307')
    expect(formatDate('2026-03-07', 'YYMMDD')).toBe('260307')
    expect(formatDate('2026-03-07', 'M/D/YYYY')).toBe('3/7/2026')
    expect(formatDate('2026-03-07', 'MMM D')).toBe('Mar 7')
    expect(formatDate('2026-03-07', 'unix')).toBe(
      String(Date.UTC(2026, 2, 7) / 1000),
    )
    expect(formatDate('2026-03-07', 'iso', 'America/New_York')).toBe(
      '2026-03-07T05:00:00.000Z',
    )
  })

  it('handles DST when converting wall-clock time', () => {
    // 2026-03-08 is the US spring-forward day.
    expect(
      new Date(
        zonedTimeToUtc(2026, 3, 8, 12, 0, 0, 0, 'America/New_York'),
      ).toISOString(),
    ).toBe('2026-03-08T16:00:00.000Z')
    expect(startOfDay('2026-07-04', 'America/Los_Angeles')).toBe(
      Date.UTC(2026, 6, 4, 7),
    )
  })

  it('interpolates date and secret variables and leaves other braces alone', () => {
    const ctx = {
      date: '2026-12-08',
      secret: (n: string) => (n === 'KEY' ? 'abc' : undefined),
    }
    expect(interpolateVars('{date-1}..{date+1:YYYYMMDD}', ctx)).toBe(
      '2026-12-07..20261209',
    )
    expect(interpolateVars('{secret:KEY}/{secret:OTHER|DEMO_KEY}', ctx)).toBe(
      'abc/DEMO_KEY',
    )
    expect(interpolateVars('{"a": 1}', ctx)).toBe('{"a": 1}')
    expect(() => interpolateVars('{secret:NOPE}', ctx)).toThrow(/NOPE/)
  })
})

describe('templates', () => {
  const item = {
    a: { b: [{ c: 1 }, { c: 2 }] },
    name: 'NEW YORK',
    n: '1234.567',
    empty: '',
    tags: [{ name: 'x' }, { name: 'y' }],
  }
  const scope = { item, root: { meta: { total: 9 } } }

  it('reads paths with dots and brackets', () => {
    expect(getPath(item, 'a.b[1].c')).toBe(2)
    expect(getPath(item, 'a.b.0.c')).toBe(1)
    expect(getPath(item, 'a.b.-1.c')).toBe(2)
    expect(getPath(item, '$')).toBe(item)
  })

  it('keeps raw values for single placeholders', () => {
    expect(render('{{a.b.0.c}}', scope)).toBe(1)
    expect(render('{{^.meta.total}}', scope)).toBe(9)
  })

  it('interpolates, falls back and filters', () => {
    expect(render('{{empty ?? name|title}}!', scope)).toBe('New York!')
    expect(render('{{n|number:1}} km', scope)).toBe('1,234.6 km')
    expect(render('{{n|mul:2|round}}', scope)).toBe(2469)
    expect(render('{{tags|pluck:name|join:/}}', scope)).toBe('x/y')
    expect(render("{{missing|default:'n/a'}}", scope)).toBe('n/a')
    expect(render('{{missing}} km', scope)).toBeUndefined()
    expect(render('{{name|slice:0:3}}', scope)).toBe('NEW')
    expect(render('{{"930"|pad:4}}', scope)).toBe('0930')
  })
})

describe('parseTime', () => {
  it('reads epoch seconds and milliseconds', () => {
    expect(parseTime(1796686320)).toEqual({ ms: 1796686320000 })
    expect(parseTime('1796686320441')).toEqual({ ms: 1796686320441 })
  })

  it('treats date-only values as calendar dates', () => {
    expect(parseTime('2026-12-07')?.date).toBe('2026-12-07')
    expect(parseTime('20261207')?.date).toBe('2026-12-07')
    expect(parseTime('12/07/2026')?.date).toBe('2026-12-07')
  })

  it('reads offset-less times in the given zone', () => {
    expect(parseTime('2026-12-07T09:30:00.000', 'America/New_York')?.ms).toBe(
      Date.UTC(2026, 11, 7, 14, 30),
    )
    expect(parseTime('2026-12-07 09:30', 'UTC')?.ms).toBe(
      Date.UTC(2026, 11, 7, 9, 30),
    )
  })

  it('respects explicit offsets', () => {
    expect(parseTime('2026-12-07T09:30:00-05:00')?.ms).toBe(
      Date.UTC(2026, 11, 7, 14, 30),
    )
    expect(parseTime('2026-12-07T09:30:00Z', 'Asia/Tokyo')?.ms).toBe(
      Date.UTC(2026, 11, 7, 9, 30),
    )
    expect(parseTime('2026-12-07T09:30:00+0530')?.ms).toBe(
      Date.UTC(2026, 11, 7, 4, 0),
    )
  })

  it('reads JPL and US formats', () => {
    expect(parseTime('2026-Dec-07 03:34')?.ms).toBe(
      Date.UTC(2026, 11, 7, 3, 34),
    )
    expect(parseTime('12/07/2026 03:15:00 PM', 'UTC')?.ms).toBe(
      Date.UTC(2026, 11, 7, 15, 15),
    )
    expect(parseTime('12/07/2026 12:05 AM', 'UTC')?.ms).toBe(
      Date.UTC(2026, 11, 7, 0, 5),
    )
  })

  it('rejects garbage', () => {
    expect(parseTime('soon')).toBeNull()
    expect(parseTime(undefined)).toBeNull()
  })
})

describe('csv', () => {
  it('parses quoted fields, escaped quotes and CRLF', () => {
    expect(parseCsv('a,b\r\n1,"x, ""y"""\r\n2,z\r\n')).toEqual([
      { a: '1', b: 'x, "y"' },
      { a: '2', b: 'z' },
    ])
  })
})

describe('mapResponse', () => {
  it('maps, windows and sorts events', () => {
    const data = {
      items: [
        { name: 'late', t: '2026-12-08T20:00:00Z' },
        { name: 'early', t: '2026-12-08T01:00:00Z' },
        { name: 'yesterday', t: '2026-12-07T23:59:59Z' },
        { name: 'all day', t: '2026-12-08' },
        { name: 'no time', t: null },
      ],
    }
    const { events, total } = mapResponse(base, data, '2026-12-08')
    expect(events.map((e) => e.title)).toEqual(['all day', 'early', 'late'])
    expect(events[0].allDay).toBe(true)
    expect(total).toBe(3)
  })

  it('applies where, fields, geo, ids and limits', () => {
    const adapter: Adapter = {
      ...base,
      limit: 1,
      map: {
        items: 'items',
        where: [{ value: '{{kind}}', in: ['a'] }],
        id: '{{code}}',
        title: '{{name}}',
        time: '{{t}}',
        url: '{{link}}',
        fields: { Kind: '{{kind|upper}}', Missing: '{{nope}}' },
        lat: '{{lat}}',
        lon: '{{lon}}',
      },
    }
    const data = {
      items: [
        {
          code: 'x',
          kind: 'a',
          name: 'one',
          t: 1796700000,
          link: 'javascript:alert(1)',
          lat: '40.7',
          lon: '-74',
        },
        {
          code: 'x',
          kind: 'a',
          name: 'two',
          t: 1796700001,
          link: 'https://ok.example',
        },
        { code: 'y', kind: 'b', name: 'three', t: 1796700002 },
      ],
    }
    const { events, total, truncated } = mapResponse(
      adapter,
      data,
      '2026-12-08',
    )
    expect(total).toBe(2)
    expect(truncated).toBe(true)
    expect(events).toEqual([
      {
        id: 'x',
        title: 'one',
        start: 1796700000000,
        fields: [['Kind', 'A']],
        geo: [40.7, -74],
      },
    ])
  })

  it('keeps everything with window "none" and supports date variables in items', () => {
    const adapter: Adapter = {
      ...base,
      window: 'none',
      map: { items: 'byDate.{date}', title: '{{year}}: {{text}}' },
    }
    const { events } = mapResponse(
      adapter,
      { byDate: { '2026-12-08': [{ year: 1941, text: 'x' }] } },
      '2026-12-08',
    )
    expect(events).toEqual([
      { id: '0', title: '1941: x', start: Date.UTC(2026, 11, 8), allDay: true },
    ])
  })
})

describe('requests', () => {
  it('builds URLs and redacts secrets', () => {
    const adapter: Adapter = {
      ...base,
      request: {
        url: 'https://example.com/{date:YYYY}/x',
        params: { key: '{secret:K}', q: "a b'%" },
      },
    }
    const secret = () => 'shh'
    expect(buildUrl(adapter, '2026-12-08', secret)).toBe(
      'https://example.com/2026/x?key=shh&q=a+b%27%25',
    )
    expect(buildUrl(adapter, '2026-12-08', secret, true)).not.toContain('shh')
  })

  it('wraps jq adapters in a jqp request', () => {
    expect(
      jqpRequestUrl(
        'https://jqp.example/api/v0',
        'https://a.example/?x=1&y=2',
        '.[0]',
      ),
    ).toBe(
      'https://jqp.example/api/v0?url=https%3A%2F%2Fa.example%2F%3Fx%3D1%26y%3D2&jq=.%5B0%5D',
    )
  })

  it('runs an adapter end to end through an injected fetch', async () => {
    const seen: string[] = []
    const fakeFetch = (async (url: string) => {
      seen.push(url)
      return new Response(
        JSON.stringify([{ name: 'quake', t: '2026-12-08T10:00:00Z' }]),
      )
    }) as unknown as typeof fetch
    const adapter: Adapter = {
      ...base,
      jq: '.items',
      map: { title: '{{name}}', time: '{{t}}' },
    }
    const result = await runAdapter(adapter, {
      date: '2026-12-08',
      fetch: fakeFetch,
      jqpUrl: 'https://jqp.example/',
    })
    expect(seen[0]).toMatch(/^https:\/\/jqp\.example\/\?url=/)
    expect(result.via).toBe('jqp')
    expect(result.events).toHaveLength(1)
  })

  it('reports upstream failures with the (redacted) URL', async () => {
    const fakeFetch = (async () =>
      new Response('nope', { status: 503 })) as unknown as typeof fetch
    await expect(
      runAdapter(base, { date: '2026-12-08', fetch: fakeFetch }),
    ).rejects.toMatchObject({
      message: 'source responded 503',
      upstream: 'https://example.com/api?start=2026-12-08&end=2026-12-09',
    })
  })
})

describe('validateAdapter', () => {
  it('accepts a good adapter', () => {
    expect(validateAdapter(base)).toEqual([])
  })

  it('rejects bad ones with useful messages', () => {
    const errors = validateAdapter({
      ...base,
      id: 'Bad Id',
      category: 'Nope',
      request: { url: 'http://x', params: { k: '{secret:X}' } },
      map: { title: '{{a|bogus}}' },
    })
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining('kebab-case'),
        expect.stringContaining('"category"'),
        expect.stringContaining('https'),
        expect.stringContaining('secrets'),
        expect.stringContaining('unknown filter "bogus"'),
      ]),
    )
  })
})

describe('jq adapters', () => {
  it('send every URL to jqp and expose the date as $date', async () => {
    const seen: string[] = []
    const fakeFetch = (async (url: string) => {
      seen.push(url)
      return new Response('[]')
    }) as unknown as typeof fetch
    const adapter: Adapter = {
      ...base,
      request: { url: ['https://a.example/{date}', 'https://b.example/'] },
      jq: '[.[][] | select(.date == $date)]',
      map: { title: '{{name}}', time: '{{@date}}' },
    }
    await runAdapter(adapter, {
      date: '2026-12-08',
      fetch: fakeFetch,
      jqpUrl: 'https://jqp.example/',
    })
    const u = new URL(seen[0])
    expect(u.searchParams.getAll('url')).toEqual([
      'https://a.example/2026-12-08',
      'https://b.example/',
    ])
    expect(u.searchParams.get('jq')).toBe(
      '"2026-12-08" as $date | [.[][] | select(.date == $date)]',
    )
  })

  it('refuse several URLs without jq', () => {
    expect(
      validateAdapter({
        ...base,
        request: { url: ['https://a.example', 'https://b.example'] },
      }),
    ).toEqual([expect.stringContaining('jq')])
  })

  it('treat 404 as empty when asked', async () => {
    const fakeFetch = (async () =>
      new Response('{"error":{}}', { status: 404 })) as unknown as typeof fetch
    const adapter: Adapter = {
      ...base,
      request: { url: 'https://a.example', notFoundIsEmpty: true },
    }
    const result = await runAdapter(adapter, {
      date: '2026-12-08',
      fetch: fakeFetch,
    })
    expect(result.events).toEqual([])
  })
})
