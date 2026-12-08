import { secretNames } from './dates'
import { checkTemplate } from './template'
import { CATEGORIES, type Adapter } from './types'

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/**
 * Check that a value is a well-formed adapter. Returns a list of problems
 * (empty when valid). Used for registry tests and for adapters pasted into
 * the UI, so it must not trust its input.
 */
export function validateAdapter(
  a: unknown,
  opts: { allowSecrets?: boolean } = {},
): string[] {
  const errors: string[] = []
  if (!isObj(a)) return ['adapter must be an object']

  const str = (key: string, required = true) => {
    const v = a[key]
    if (v === undefined && !required) return
    if (typeof v !== 'string' || v.trim() === '')
      errors.push(`"${key}" must be a non-empty string`)
  }
  str('id')
  if (typeof a.id === 'string' && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.id)) {
    errors.push('"id" must be kebab-case (a-z, 0-9, -)')
  }
  str('name')
  str('description')
  str('homepage')
  str('region')
  str('jq', false)
  str('notes', false)
  if (!CATEGORIES.includes(a.category as never)) {
    errors.push(`"category" must be one of: ${CATEGORIES.join(', ')}`)
  }
  if (a.timezone !== undefined) {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: String(a.timezone) })
    } catch {
      errors.push(
        `"timezone" ${JSON.stringify(a.timezone)} is not an IANA zone`,
      )
    }
  }
  if (a.window !== undefined && a.window !== 'day' && a.window !== 'none') {
    errors.push('"window" must be "day" or "none"')
  }
  if (
    a.limit !== undefined &&
    !(Number.isInteger(a.limit) && (a.limit as number) > 0)
  ) {
    errors.push('"limit" must be a positive integer')
  }

  const req = a.request
  if (!isObj(req)) errors.push('"request" must be an object')
  else {
    const urls = Array.isArray(req.url) ? req.url : [req.url]
    if (
      urls.length === 0 ||
      urls.some((u) => typeof u !== 'string' || !/^https:\/\//.test(u))
    ) {
      errors.push('"request.url" must be an https URL (or a list of them)')
    }
    if (urls.length > 1 && typeof a.jq !== 'string') {
      errors.push('several request URLs need a "jq" filter to combine them')
    }
    if (req.params !== undefined) {
      if (!isObj(req.params)) errors.push('"request.params" must be an object')
      else
        for (const [k, v] of Object.entries(req.params)) {
          if (typeof v !== 'string' && typeof v !== 'number') {
            errors.push(`"request.params.${k}" must be a string or number`)
          }
        }
    }
    if (req.headers !== undefined && !isObj(req.headers))
      errors.push('"request.headers" must be an object')
    if (
      req.format !== undefined &&
      req.format !== 'json' &&
      req.format !== 'csv'
    ) {
      errors.push('"request.format" must be "json" or "csv"')
    }
    if (!opts.allowSecrets) {
      const all = [
        ...urls,
        ...Object.values(isObj(req.params) ? req.params : {}),
      ]
        .map(String)
        .join(' ')
      if (secretNames(all).length)
        errors.push('secrets are only available to built-in adapters')
    }
  }

  const map = a.map
  if (!isObj(map)) errors.push('"map" must be an object')
  else {
    if (typeof map.title !== 'string') errors.push('"map.title" is required')
    for (const key of [
      'items',
      'id',
      'title',
      'time',
      'end',
      'url',
      'body',
      'image',
      'lat',
      'lon',
    ]) {
      const v = map[key]
      if (v === undefined) continue
      if (typeof v !== 'string') errors.push(`"map.${key}" must be a string`)
      else {
        const problem = checkTemplate(v)
        if (problem) errors.push(`"map.${key}": ${problem}`)
      }
    }
    if (map.allDay !== undefined && typeof map.allDay !== 'boolean')
      errors.push('"map.allDay" must be a boolean')
    if (map.fields !== undefined) {
      if (!isObj(map.fields)) errors.push('"map.fields" must be an object')
      else
        for (const [label, v] of Object.entries(map.fields)) {
          if (typeof v !== 'string')
            errors.push(`"map.fields.${label}" must be a string`)
          else {
            const problem = checkTemplate(v)
            if (problem) errors.push(`"map.fields.${label}": ${problem}`)
          }
        }
    }
    if (map.where !== undefined) {
      if (!Array.isArray(map.where)) errors.push('"map.where" must be a list')
      else
        map.where.forEach((c, i) => {
          if (!isObj(c) || typeof c.value !== 'string')
            errors.push(`"map.where[${i}].value" is required`)
          else
            for (const key of ['matches', 'notMatches'] as const) {
              if (typeof c[key] !== 'string') continue
              try {
                new RegExp(c[key] as string)
              } catch {
                errors.push(
                  `"map.where[${i}].${key}" is not a valid regular expression`,
                )
              }
            }
        })
    }
  }

  try {
    if (JSON.stringify(JSON.parse(JSON.stringify(a))) !== JSON.stringify(a)) {
      errors.push('adapter must be plain JSON')
    }
  } catch {
    errors.push('adapter must be plain JSON')
  }
  return errors
}

export function assertAdapter(
  a: unknown,
  opts?: { allowSecrets?: boolean },
): Adapter {
  const errors = validateAdapter(a, opts)
  if (errors.length) throw new Error(errors.join('; '))
  return a as Adapter
}
