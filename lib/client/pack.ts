import type { SourceEvent } from '@/lib/adapter/types'

export interface Tile {
  event: SourceEvent
  /** px from the top of the timeline body */
  top: number
  lane: number
}

export interface Packed {
  /** Sorted by `top`, so a visible window can be found by binary search. */
  tiles: Tile[]
  lanes: number
}

/**
 * Lay timed events out as fixed-height tiles at their real time. A tile goes
 * into the leftmost lane that is free at its top; overlapping tiles spill into
 * new lanes, so busy sources grow into wide walls. Past `maxLanes` a tile is
 * shingled over the lane that frees up soonest, so nothing is ever hidden
 * behind a count.
 */
export function packTiles(
  events: SourceEvent[],
  rangeStart: number,
  hourHeight: number,
  tileHeight: number,
  maxLanes: number,
  gap = 2,
): Packed {
  const timed = events
    .filter((e) => !e.allDay)
    .sort((a, b) => a.start - b.start || a.id.localeCompare(b.id))
  const ends: number[] = []
  const tiles: Tile[] = []
  for (const event of timed) {
    const top = ((event.start - rangeStart) / 3_600_000) * hourHeight
    let lane = ends.findIndex((end) => end <= top)
    if (lane === -1) {
      if (ends.length < maxLanes) {
        lane = ends.length
        ends.push(0)
      } else {
        lane = 0
        for (let i = 1; i < ends.length; i++) if (ends[i] < ends[lane]) lane = i
      }
    }
    ends[lane] = top + tileHeight + gap
    tiles.push({ event, top, lane })
  }
  return { tiles, lanes: Math.max(1, ends.length) }
}

/** Index of the first tile whose top is >= `top`. */
export function firstTileAt(tiles: Tile[], top: number): number {
  let lo = 0
  let hi = tiles.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (tiles[mid].top < top) lo = mid + 1
    else hi = mid
  }
  return lo
}
