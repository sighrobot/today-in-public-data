/**
 * Item templates: `{{path ?? other.path | filter:arg}}`.
 *
 * - A template that is exactly one `{{…}}` returns the raw value (numbers stay
 *   numbers, arrays stay arrays). Anything else is interpolated into a string.
 * - Paths are dot separated; `a.0.b` and `a[0].b` are equivalent. `$` is the
 *   current item, `^` the whole (transformed) response, `@date` the requested
 *   date (YYYY-MM-DD).
 * - `??` picks the first alternative that is not null, undefined or "".
 * - Filters run left to right. See FILTERS below.
 */

export type Scope = { item: unknown; root: unknown; date?: string }

export function getPath(obj: unknown, path: string): unknown {
  const trimmed = path.trim()
  if (trimmed === '' || trimmed === '$') return obj
  const segments = trimmed
    .replace(/\[(\d+)\]/g, '.$1')
    .split('.')
    .filter(Boolean)
  let cur: unknown = obj
  for (const seg of segments) {
    if (cur == null) return undefined
    if (Array.isArray(cur) && /^-?\d+$/.test(seg)) {
      const i = Number(seg)
      cur = cur[i < 0 ? cur.length + i : i]
    } else if (typeof cur === 'object') {
      cur = (cur as Record<string, unknown>)[seg]
    } else {
      return undefined
    }
  }
  return cur
}

function isEmpty(v: unknown) {
  return (
    v === undefined ||
    v === null ||
    v === '' ||
    (typeof v === 'number' && Number.isNaN(v))
  )
}

function toNumber(v: unknown): number {
  if (typeof v === 'number') return v
  if (typeof v === 'string' && v.trim() !== '')
    return Number(v.replace(/,/g, ''))
  return NaN
}

const titleCase = (s: string) =>
  s
    .toLowerCase()
    .replace(/(^|[\s\-/(])([a-z])/g, (_, pre, c) => pre + c.toUpperCase())

type Filter = (v: unknown, ...args: string[]) => unknown

export const FILTERS: Record<string, Filter> = {
  /** 1234.5 → "1,234.5" (optional max fraction digits) */
  number: (v, digits) => {
    const n = toNumber(v)
    if (Number.isNaN(n)) return v
    return n.toLocaleString('en-US', {
      maximumFractionDigits: digits === undefined ? 2 : Number(digits),
    })
  },
  round: (v) => {
    const n = toNumber(v)
    return Number.isNaN(n) ? v : Math.round(n)
  },
  fixed: (v, digits = '0') => {
    const n = toNumber(v)
    return Number.isNaN(n) ? v : n.toFixed(Number(digits))
  },
  mul: (v, x) => toNumber(v) * Number(x),
  div: (v, x) => toNumber(v) / Number(x),
  add: (v, x) => toNumber(v) + Number(x),
  abs: (v) => Math.abs(toNumber(v)),
  upper: (v) => (isEmpty(v) ? v : String(v).toUpperCase()),
  lower: (v) => (isEmpty(v) ? v : String(v).toLowerCase()),
  title: (v) => (isEmpty(v) ? v : titleCase(String(v))),
  /** Title-case text only when it is ALL CAPS; leave mixed case alone. */
  caps: (v) => {
    if (isEmpty(v)) return v
    const s = String(v)
    return /[a-z]/.test(s) || !/[A-Z]/.test(s) ? s : titleCase(s)
  },
  capitalize: (v) => {
    if (isEmpty(v)) return v
    const s = String(v)
    return s.charAt(0).toUpperCase() + s.slice(1)
  },
  trim: (v) => (isEmpty(v) ? v : String(v).trim()),
  /** Collapse whitespace and strip HTML tags. */
  text: (v) =>
    isEmpty(v)
      ? v
      : String(v)
          .replace(/<[^>]*>/g, ' ')
          .replace(/&nbsp;/g, ' ')
          .replace(/&amp;/g, '&')
          .replace(/&quot;/g, '"')
          .replace(/&#0?39;/g, "'")
          .replace(/\s+/g, ' ')
          .trim(),
  truncate: (v, n = '120') => {
    if (isEmpty(v)) return v
    const s = String(v)
    const max = Number(n)
    return s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s
  },
  default: (v, fallback = '') => (isEmpty(v) ? fallback : v),
  join: (v, sep = ', ') =>
    Array.isArray(v) ? v.filter((x) => !isEmpty(x)).join(sep) : v,
  /** Map an array of objects to one key: `{{agencies|pluck:name|join}}` */
  pluck: (v, key) => (Array.isArray(v) ? v.map((x) => getPath(x, key)) : v),
  first: (v) => (Array.isArray(v) ? v[0] : v),
  last: (v) => (Array.isArray(v) ? v[v.length - 1] : v),
  count: (v) => (Array.isArray(v) ? v.length : isEmpty(v) ? 0 : 1),
  json: (v) => JSON.stringify(v),
  encode: (v) => (isEmpty(v) ? v : encodeURIComponent(String(v))),
  /** `{{is_hazardous|yesno}}` → "Yes" / "No" */
  yesno: (v, yes = 'Yes', no = 'No') =>
    isEmpty(v)
      ? v
      : v === true || v === 'true' || v === 'Y' || v === 1 || v === '1'
        ? yes
        : no,
  /** Prefix/suffix only when the value is non-empty. */
  prefix: (v, p = '') => (isEmpty(v) ? v : p + String(v)),
  suffix: (v, s = '') => (isEmpty(v) ? v : String(v) + s),
  /** Substring by index: `{{crash_date|slice:0:10}}` */
  slice: (v, start = '0', end) =>
    isEmpty(v)
      ? v
      : String(v).slice(
          Number(start),
          end === undefined ? undefined : Number(end),
        ),
  /** Left-pad with zeros: `{{time|pad:4}}` turns "930" into "0930". */
  pad: (v, width = '2') =>
    isEmpty(v) ? v : String(v).padStart(Number(width), '0'),
  /** Replace a literal substring: `{{x|replace:_:" "}}` (quote args that need spaces) */
  replace: (v, from = '', to = '') =>
    isEmpty(v) ? v : String(v).split(from).join(to),
  /**
   * Look up a value in a `k=v,k=v` table, keeping the input when not found.
   * Arrays are looked up element by element.
   */
  lookup: (v, ...pairs) => {
    const table: Record<string, string> = Object.fromEntries(
      pairs
        .join(':')
        .split(',')
        .map((p) => p.split('=').map((x) => x.trim())),
    )
    const one = (x: unknown) => (isEmpty(x) ? x : (table[String(x)] ?? x))
    return Array.isArray(v) ? v.map(one) : one(v)
  },
  /** Text before the first occurrence of a separator. */
  before: (v, sep = '') => {
    if (isEmpty(v)) return v
    const s = String(v)
    const i = s.indexOf(sep)
    return i === -1 ? s : s.slice(0, i)
  },
  /** Text after the first occurrence of a separator. */
  after: (v, sep = '') => {
    if (isEmpty(v)) return v
    const s = String(v)
    const i = s.indexOf(sep)
    return i === -1 ? s : s.slice(i + sep.length)
  },
}

/** Split on a separator that is not inside quotes. */
function splitTop(s: string, sep: string): string[] {
  const out: string[] = []
  let buf = ''
  let quote: string | null = null
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (quote) {
      if (c === quote) quote = null
      buf += c
    } else if (c === "'" || c === '"') {
      quote = c
      buf += c
    } else if (s.startsWith(sep, i)) {
      out.push(buf)
      buf = ''
      i += sep.length - 1
    } else {
      buf += c
    }
  }
  out.push(buf)
  return out
}

const unquote = (s: string) => {
  const t = s.trim()
  return /^(['"]).*\1$/.test(t) ? t.slice(1, -1) : t
}

function evalAlternative(expr: string, scope: Scope): unknown {
  const [head, ...filters] = splitTop(expr, '|')
  const h = head.trim()
  let value: unknown
  if (/^(['"]).*\1$/.test(h)) value = h.slice(1, -1)
  else if (h === '^' || h.startsWith('^.'))
    value = getPath(scope.root, h.slice(2))
  else if (h === '@date') value = scope.date
  else value = getPath(scope.item, h)
  for (const f of filters) {
    const [name, ...args] = splitTop(f, ':')
    const fn = FILTERS[name.trim()]
    if (!fn) throw new Error(`unknown filter "${name.trim()}"`)
    value = fn(value, ...args.map(unquote))
  }
  return value
}

export function evalExpression(expr: string, scope: Scope): unknown {
  let last: unknown
  for (const alt of splitTop(expr, '??')) {
    last = evalAlternative(alt, scope)
    if (!isEmpty(last)) return last
  }
  return last
}

const SINGLE_RE = /^\{\{([^{}]+)\}\}$/
const ANY_RE = /\{\{([^{}]+)\}\}/g

/** Evaluate an item template. */
export function render(template: string, scope: Scope): unknown {
  const single = SINGLE_RE.exec(template.trim())
  if (single) return evalExpression(single[1], scope)
  if (!template.includes('{{')) return template
  let sawValue = false
  const out = template.replace(ANY_RE, (_, expr: string) => {
    const v = evalExpression(expr, scope)
    if (isEmpty(v)) return ''
    sawValue = true
    return typeof v === 'object' ? JSON.stringify(v) : String(v)
  })
  // A template whose every placeholder was empty yields nothing, so optional
  // fields like "{{x}} km" don't render as " km".
  return sawValue ? out.trim() : undefined
}

export function renderString(
  template: string | undefined,
  scope: Scope,
): string | undefined {
  if (template === undefined) return undefined
  const v = render(template, scope)
  if (isEmpty(v)) return undefined
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

/** Validate a template's syntax and filter names without data. */
export function checkTemplate(template: string): string | null {
  try {
    for (const m of template.matchAll(ANY_RE)) {
      for (const alt of splitTop(m[1], '??')) {
        const [, ...filters] = splitTop(alt, '|')
        for (const f of filters) {
          const name = splitTop(f, ':')[0].trim()
          if (!FILTERS[name]) return `unknown filter "${name}"`
        }
      }
    }
    return null
  } catch (e) {
    return (e as Error).message
  }
}
