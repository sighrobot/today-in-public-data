import { describe, expect, it } from 'vitest'
import type { SourceEvent } from '@/lib/adapter/types'
import { firstTileAt, packTiles } from './pack'

const MIN = 60_000
const ev = (id: string, minutes: number, allDay = false): SourceEvent => ({
  id,
  title: id,
  start: minutes * MIN,
  allDay,
})

describe('packTiles', () => {
  // 60px per hour, 30px tiles: a tile covers 30 minutes (plus a 2px gap).
  const pack = (events: SourceEvent[], max = 10) =>
    packTiles(events, 0, 60, 30, max)

  it('puts events that do not overlap in one lane', () => {
    const { tiles, lanes } = pack([ev('a', 0), ev('b', 40), ev('c', 90)])
    expect(lanes).toBe(1)
    expect(tiles.map((t) => [t.event.id, t.top, t.lane])).toEqual([
      ['a', 0, 0],
      ['b', 40, 0],
      ['c', 90, 0],
    ])
  })

  it('spills overlapping events into new lanes and reuses freed ones', () => {
    const { tiles, lanes } = pack([
      ev('c', 10),
      ev('a', 0),
      ev('b', 5),
      ev('d', 33),
    ])
    expect(lanes).toBe(3)
    expect(tiles.map((t) => `${t.event.id}${t.lane}`)).toEqual([
      'a0',
      'b1',
      'c2',
      'd0',
    ])
  })

  it('shingles over the lane that frees up first past the lane cap', () => {
    const { tiles, lanes } = pack(
      [ev('a', 0), ev('b', 1), ev('c', 2), ev('d', 3)],
      2,
    )
    expect(lanes).toBe(2)
    expect(tiles.map((t) => t.lane)).toEqual([0, 1, 0, 1])
  })

  it('skips all-day events', () => {
    const { tiles, lanes } = pack([ev('a', 0, true)])
    expect(tiles).toEqual([])
    expect(lanes).toBe(1)
  })

  it('finds the first tile at a position', () => {
    const { tiles } = pack([ev('a', 0), ev('b', 40), ev('c', 90)])
    expect(firstTileAt(tiles, 0)).toBe(0)
    expect(firstTileAt(tiles, 1)).toBe(1)
    expect(firstTileAt(tiles, 90)).toBe(2)
    expect(firstTileAt(tiles, 91)).toBe(3)
  })
})
