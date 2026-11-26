import { createRng, shuffleArray } from '../engine/random'
import { isFreeTile } from '../engine/geometry'
import { buildStandardPairs } from '../engine/tiles'
import { validateLayout } from './layouts'
import type { Layout, Position, Tile } from '../types'

export interface SolvableBoard {
  tiles: Tile[]
  /** Urutan pasangan yang terbukti valid, langsung bisa dipakai sebagai solusi. */
  solution: Array<[string, string]>
}

function availablePairsForTiles(tiles: readonly Tile[]): string[] {
  const counts = new Map<string, number>()
  for (const tile of tiles) counts.set(tile.typeId, (counts.get(tile.typeId) ?? 0) + 1)
  const pairs: string[] = []
  for (const [typeId, count] of counts) {
    if (count % 2 !== 0) throw new Error(`Jumlah ubin ${typeId} ganjil; tidak dapat dibentuk pasangan.`)
    for (let i = 0; i < count / 2; i += 1) pairs.push(typeId)
  }
  return pairs
}

/**
 * Membangkitkan papan yang DIJAMIN solvable.
 *
 * Cara kerja: mulai dari semua posisi sebagai "masih ada", lalu berulang kali
 * ambil dua ubin yang sedang bebas, beri mereka pasangan identik, dan tandai
 * sebagai sudah diambil. Karena setiap pasangan diambil saat kedua ubin
 * benar-benar bebas, urutan pengambilan itu sendiri adalah solusi valid.
 */
export function generateSolvableBoard(layout: Layout, seed: string | number): SolvableBoard {
  const validation = validateLayout(layout)
  if (!validation.valid) throw new Error(validation.errors[0] ?? 'Layout tidak valid.')

  const pairCount = layout.positions.length / 2
  const standardPairs = buildStandardPairs()
  let lastError = 'Gagal membangkitkan papan.'

  for (let attempt = 0; attempt < 400; attempt += 1) {
    const rng = createRng(seed, attempt)
    // Jika layout kustom lebih besar dari dek standar, ulangi pasangan yang ada.
    const pool: string[][] = []
    while (pool.length < pairCount) pool.push(...shuffleArray(standardPairs, rng))
    const shuffledPool = shuffleArray(pool, rng).slice(0, pairCount).flat()

    const tiles: Tile[] = layout.positions.map((position, index) => ({
      ...position,
      uid: `t-${index}`,
      typeId: '',
      removed: false
    }))
    let remaining = [...tiles]
    const solution: Array<[string, string]> = []
    let ok = true

    for (let step = 0; step < pairCount; step += 1) {
      const free = remaining.filter((tile) => isFreeTile(tile, remaining))
      if (free.length < 2) {
        ok = false
        break
      }
      const first = free[Math.floor(rng() * free.length)]!
      const otherFree = free.filter((tile) => tile.uid !== first.uid)
      const second = otherFree[Math.floor(rng() * otherFree.length)]!
      const typeId = shuffledPool[step * 2]!
      if (shuffledPool[step * 2 + 1] !== typeId) throw new Error('Pasangan pembangkit tidak identik.')

      first.typeId = typeId
      second.typeId = typeId
      solution.push([first.uid, second.uid])
      first.removed = true
      second.removed = true
      remaining = remaining.filter((tile) => !tile.removed)
    }

    if (ok && remaining.length === 0 && tiles.every((tile) => tile.typeId !== '')) {
      for (const tile of tiles) tile.removed = false
      return { tiles, solution }
    }
    lastError = 'Pembangkitan mencapai jalan buntu; mencoba ulang dengan urutan lain.'
  }

  throw new Error(lastError)
}

/** Mengacak ulang ubin yang masih ada tanpa merusak pasangan dan solvability. */
export function reshuffleBoard(tiles: readonly Tile[], seed: string | number): SolvableBoard {
  const active = tiles.filter((tile) => !tile.removed)
  if (active.length === 0) return { tiles: [...tiles], solution: [] }
  const pairs = availablePairsForTiles(active)
  const positions = active.map(({ x, y, z }) => ({ x, y, z }))
  const uids = active.map((tile) => tile.uid)

  let lastError = 'Pengacakan gagal.'
  for (let attempt = 0; attempt < 300; attempt += 1) {
    try {
      const rng = createRng(seed, attempt)
      const orderedPairs = shuffleArray(pairs, rng)
      const result = buildSolvableArrangementWithRng(positions, orderedPairs, uids, rng)
      const byUid = new Map(result.tiles.map((tile) => [tile.uid, tile.typeId]))
      return {
        tiles: tiles.map((tile) => {
          const typeId = byUid.get(tile.uid)
          return typeId === undefined ? tile : { ...tile, typeId }
        }),
        solution: result.solution
      }
    } catch (error) {
      lastError = error instanceof Error ? error.message : lastError
    }
  }
  throw new Error(lastError)
}

function buildSolvableArrangementWithRng(
  positions: readonly Position[],
  pairTypeIds: readonly string[],
  uids: readonly string[],
  rng: () => number
): SolvableBoard {
  const tiles: Tile[] = positions.map((position, index) => ({
    ...position,
    uid: uids[index] ?? `t-${index}`,
    typeId: '',
    removed: false
  }))
  let remaining = [...tiles]
  const solution: Array<[string, string]> = []

  for (let step = 0; step < pairTypeIds.length; step += 1) {
    const free = remaining.filter((tile) => isFreeTile(tile, remaining))
    if (free.length < 2) throw new Error('Tidak ada dua ubin bebas pada langkah pengacakan.')
    const first = free[Math.floor(rng() * free.length)]!
    const otherFree = free.filter((tile) => tile.uid !== first.uid)
    const second = otherFree[Math.floor(rng() * otherFree.length)]!
    const typeId = pairTypeIds[step]!
    first.typeId = typeId
    second.typeId = typeId
    solution.push([first.uid, second.uid])
    first.removed = true
    second.removed = true
    remaining = remaining.filter((tile) => !tile.removed)
  }
  for (const tile of tiles) tile.removed = false
  return { tiles, solution }
}

/** Memeriksa sebuah solusi dengan aturan game yang sama seperti UI. */
export function verifySolution(tiles: readonly Tile[], solution: readonly [string, string][]): boolean {
  // Mempertahankan status removed memungkinkan verifikasi shuffle pada papan
  // yang sudah sebagian dibersihkan.
  const board = tiles.map((tile) => ({ ...tile }))
  const byUid = new Map(board.map((tile) => [tile.uid, tile]))

  for (const [firstUid, secondUid] of solution) {
    const first = byUid.get(firstUid)
    const second = byUid.get(secondUid)
    if (!first || !second || first === second) return false
    if (first.removed || second.removed) return false
    if (first.typeId !== second.typeId) return false
    if (!isFreeTile(first, board)) return false
    first.removed = true
    if (!isFreeTile(second, board)) return false
    second.removed = true
  }
  return board.every((tile) => tile.removed)
}
