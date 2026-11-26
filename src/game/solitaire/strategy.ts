import { getFreeTiles } from '../engine/geometry'
import { getAvailablePairs } from './pairs'
import type { AvailablePair, StrategyHint, Tile } from '../types'

function simulateRemoval(tiles: readonly Tile[], pair: AvailablePair): Tile[] {
  const first = tiles.find((tile) => tile.uid === pair.first)
  const second = tiles.find((tile) => tile.uid === pair.second)
  if (!first || !second) return [...tiles]
  return tiles.map((tile) =>
    tile.uid === pair.first || tile.uid === pair.second ? { ...tile, removed: true } : tile
  )
}

function baseHint(pair: AvailablePair, tier: StrategyHint['tier'], reason: string, confidence: number): StrategyHint {
  return {
    first: pair.first,
    second: pair.second,
    typeId: pair.typeId,
    reason,
    confidence: Math.max(0, Math.min(100, Math.round(confidence))),
    tier
  }
}

export function findStrategyHint(tiles: readonly Tile[], tier: StrategyHint['tier']): StrategyHint | null {
  const pairs = getAvailablePairs(tiles)
  if (pairs.length === 0) return null
  if (tier === 'basic') {
    return baseHint(pairs[0]!, 'basic', 'Pasangan ini bebas sekarang. Ambil untuk membuka ubin di sekitarnya.', 55)
  }

  const freeBefore = getFreeTiles(tiles).length
  const scored = pairs.map((pair) => {
    const after = simulateRemoval(tiles, pair)
    const freeAfter = getFreeTiles(after).length
    const unlocked = Math.max(0, freeAfter - Math.max(0, freeBefore - 2))
    const nextPairs = getAvailablePairs(after).length
    const layerBonus = Math.max(
      0,
      ...[pair.first, pair.second].map((uid) => tiles.find((tile) => tile.uid === uid)?.z ?? 0)
    )
    return { pair, freeAfter, unlocked, nextPairs, layerBonus }
  })

  if (tier === 'smart') {
    scored.sort((a, b) => b.nextPairs - a.nextPairs || b.unlocked - a.unlocked || b.layerBonus - a.layerBonus)
    const best = scored[0]!
    const confidence = 45 + Math.min(45, best.nextPairs * 6 + best.unlocked * 3)
    return baseHint(
      best.pair,
      'smart',
      `Mengambil pasangan ini menyisakan ${best.nextPairs} pasangan dan membebaskan ${best.unlocked} ubin baru, jadi pilihan berikutnya lebih banyak.`,
      confidence
    )
  }

  // Expert: evaluasi dua langkah dengan heuristik lokal (bukan solver optimal).
  const expertScored = scored.map((entry) => {
    const after = simulateRemoval(tiles, entry.pair)
    const followUps = getAvailablePairs(after)
    const bestFollowUp = followUps.reduce((max, candidate) => {
      const secondState = simulateRemoval(after, candidate)
      return Math.max(max, getAvailablePairs(secondState).length)
    }, 0)
    const heuristic = entry.nextPairs * 8 + entry.unlocked * 4 + bestFollowUp * 3 + entry.layerBonus * 2
    return { ...entry, bestFollowUp, heuristic }
  })
  expertScored.sort((a, b) => b.heuristic - a.heuristic || b.nextPairs - a.nextPairs)
  const best = expertScored[0]!
  const confidence = 40 + Math.min(55, best.heuristic)
  return baseHint(
    best.pair,
    'expert',
    `Heuristik dua langkah: setelah pasangan ini masih ada ${best.nextPairs} pilihan, dan langkah lanjutan terbaik menyisakan ${best.bestFollowUp} pasangan. Saran ini menggunakan perkiraan lokal, bukan jaminan solusi optimal.`,
    confidence
  )
}

export interface BoardDifficulty {
  score: number
  label: string
  pairCount: number
  freeCount: number
  layers: number
}

/** Menilai tingkat kesulitan papan saat ini untuk ditampilkan ke pemain. */
export function getBoardDifficulty(tiles: readonly Tile[]): BoardDifficulty {
  const active = tiles.filter((tile) => !tile.removed)
  const pairCount = getAvailablePairs(active).length
  const freeCount = getFreeTiles(active).length
  const layers = active.reduce((max, tile) => Math.max(max, tile.z + 1), 0)
  const ratio = active.length === 0 ? 1 : pairCount / (active.length / 2)
  const score = Math.max(0, Math.min(100, Math.round(100 - ratio * 70 - layers * 3)))
  const label = score < 25 ? 'Sangat mudah' : score < 50 ? 'Sedang' : score < 75 ? 'Menantang' : 'Sulit'
  return { score, label, pairCount, freeCount, layers }
}
