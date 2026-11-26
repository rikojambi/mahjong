import { getFreeTiles } from '../engine/geometry'
import type { AvailablePair, Tile } from '../types'

/** Semua pasangan yang bisa diambil sekarang (dua ubin bebas berjenis sama). */
export function getAvailablePairs(tiles: readonly Tile[]): AvailablePair[] {
  const free = getFreeTiles(tiles)
  const groups = new Map<string, Tile[]>()
  for (const tile of free) {
    const group = groups.get(tile.typeId) ?? []
    group.push(tile)
    groups.set(tile.typeId, group)
  }
  const pairs: AvailablePair[] = []
  for (const [typeId, group] of groups) {
    for (let i = 0; i < group.length; i += 1) {
      for (let j = i + 1; j < group.length; j += 1) {
        pairs.push({ first: group[i]!.uid, second: group[j]!.uid, typeId })
      }
    }
  }
  return pairs
}

export function hasAvailablePair(tiles: readonly Tile[]): boolean {
  const seen = new Set<string>()
  for (const tile of getFreeTiles(tiles)) {
    if (seen.has(tile.typeId)) return true
    seen.add(tile.typeId)
  }
  return false
}

export function countFreePairs(tiles: readonly Tile[]): number {
  return getAvailablePairs(tiles).length
}
