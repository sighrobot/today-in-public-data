import { describe, expect, it } from 'vitest'
import { validateAdapter } from '@/lib/adapter/validate'
import { adapterById, adapters, DEFAULT_SOURCES } from '.'

describe('adapter registry', () => {
  it('has unique ids', () => {
    expect(new Set(adapters.map((a) => a.id)).size).toBe(adapters.length)
  })

  it.each(adapters.map((a) => [a.id, a] as const))(
    '%s is valid, plain JSON',
    (_, adapter) => {
      expect(validateAdapter(adapter, { allowSecrets: true })).toEqual([])
      expect(JSON.parse(JSON.stringify(adapter))).toEqual(adapter)
    },
  )

  it('defaults to real adapters', () => {
    for (const id of DEFAULT_SOURCES) expect(adapterById[id]).toBeDefined()
  })
})
