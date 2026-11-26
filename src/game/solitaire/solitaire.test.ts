import { describe, expect, it } from 'vitest'
import { getFreeTiles, isCovered, isFreeTile, hasSideBlocker } from '../engine/geometry'
import { buildStandardPairs } from '../engine/tiles'
import { generateSolvableBoard, verifySolution } from './generator'
import { LAYOUTS, parseCustomLayout, validateLayout } from './layouts'
import {
  createSolitaireState,
  getTileById,
  restartGame,
  selectTile,
  serializeGame,
  restoreGame,
  tryMatch,
  undoMove,
  useHint,
  useShuffle
} from './board'
import { getAvailablePairs, hasAvailablePair } from './pairs'
import { findStrategyHint } from './strategy'
import { calculateStars, matchPoints } from '../scoring/score'
import type { Layout, Tile } from '../types'

function tile(uid: string, x: number, y: number, z: number, typeId = 'bamboo-1'): Tile {
  return { uid, x, y, z, typeId, removed: false }
}

describe('geometri ubin', () => {
  const base = tile('base', 0, 0, 0)
  const right = tile('right', 2, 0, 0)
  const top = tile('top', 0, 0, 1)
  const tiles = [base, right, top]

  it('mendeteksi ubin tertutup', () => {
    expect(isCovered(base, tiles)).toBe(true)
    expect(isCovered(right, tiles)).toBe(false)
    expect(isCovered(top, tiles)).toBe(false)
  })

  it('mendeteksi penghalang kiri dan kanan', () => {
    expect(hasSideBlocker(right, tiles, 'left')).toBe(true)
    expect(hasSideBlocker(base, tiles, 'right')).toBe(true)
    expect(hasSideBlocker(top, tiles, 'right')).toBe(false)
  })

  it('ubin bebas bila tidak tertutup dan minimal satu sisi terbuka', () => {
    expect(isFreeTile(top, tiles)).toBe(true)
    expect(isFreeTile(base, tiles)).toBe(false) // masih tertutup
    expect(isFreeTile(right, tiles)).toBe(true) // sisi kanan terbuka
    expect(getFreeTiles(tiles).map((item) => item.uid)).toEqual(['right', 'top'])
    expect(isFreeTile({ ...right, removed: true }, tiles)).toBe(false)
  })

  it('ubin dengan kedua sisi terhalang tidak bebas', () => {
    const middle = tile('middle', 2, 0, 0)
    const row = [tile('left', 0, 0, 0), middle, tile('right2', 4, 0, 0)]
    expect(isFreeTile(middle, row)).toBe(false)
    expect(isFreeTile(row[0]!, row)).toBe(true)
  })
})

describe('layout', () => {
  it('semua layout bawaan valid dan berjumlah genap', () => {
    for (const layout of LAYOUTS.filter((item) => item.id !== 'custom')) {
      const result = validateLayout(layout)
      expect(result.valid, `${layout.id}: ${result.errors.join(', ')}`).toBe(true)
      expect(layout.positions.length).toBe(144)
    }
  })

  it('menolak layout kustom dengan jumlah ganjil', () => {
    expect(() => parseCustomLayout('[{"x":0,"y":0,"z":0}]')).toThrow(/genap/)
  })

  it('menerima layout kustom yang valid', () => {
    const layout = parseCustomLayout('[{"x":0,"y":0,"z":0},{"x":4,"y":0,"z":0}]')
    expect(layout.positions).toHaveLength(2)
  })
})

describe('generator papan solvable', () => {
  it('dek standar menyediakan lebih dari cukup pasangan identik', () => {
    const pairs = buildStandardPairs()
    expect(pairs.length).toBeGreaterThanOrEqual(72)
    expect(pairs.every(([a, b]) => a === b)).toBe(true)
  })

  it('menghasilkan papan yang dapat diselesaikan untuk semua layout dan beberapa seed', () => {
    for (const layout of LAYOUTS.filter((item) => item.id !== 'custom')) {
      for (const seed of ['level-1', 'level-77', 12345]) {
        const board = generateSolvableBoard(layout, seed)
        expect(board.tiles).toHaveLength(144)
        expect(board.solution).toHaveLength(72)
        expect(verifySolution(board.tiles, board.solution)).toBe(true)
      }
    }
  })

  it('menghasilkan papan identik untuk seed yang sama', () => {
    const layout = LAYOUTS[0]!
    const first = generateSolvableBoard(layout, 'sama')
    const second = generateSolvableBoard(layout, 'sama')
    expect(first.tiles.map((item) => item.typeId)).toEqual(second.tiles.map((item) => item.typeId))
  })

  it('mengembalikan solusi palsu jika pasangan tidak cocok', () => {
    const board = generateSolvableBoard(LAYOUTS[0]!, 'cek')
    const broken = board.solution.map(([a, b], index) =>
      index === 0 ? ([a, a] as [string, string]) : ([a, b] as [string, string])
    )
    expect(verifySolution(board.tiles, broken)).toBe(false)
  })
})

describe('mesin solitaire', () => {
  const makeState = (seed = 'test-game') =>
    createSolitaireState({ layoutId: 'turtle', seed, levelId: 'level-1', difficulty: 'mudah' })

  it('membuat papan baru dengan posisi dan pasangan yang valid', () => {
    const state = makeState()
    expect(state.tiles).toHaveLength(144)
    expect(state.status).toBe('playing')
    expect(getAvailablePairs(state.tiles).length).toBeGreaterThan(0)
  })

  it('hanya mencocokkan ubin identik dan bebas', () => {
    const state = makeState()
    const available = getAvailablePairs(state.tiles)[0]!
    const after = tryMatch(state, available.first, available.second, state.startedAt + 1000)
    expect(after.matchedPairs).toBe(1)
    expect(after.moves).toBe(1)
    expect(after.score).toBeGreaterThan(0)
    expect(getTileById(after, available.first)?.removed).toBe(true)
    expect(getTileById(after, available.second)?.removed).toBe(true)

    const other = getAvailablePairs(after.tiles)[0]!
    const wrong = tryMatch(after, available.first, other.first)
    expect(wrong.matchedPairs).toBe(1)
    expect(wrong.message).toMatch(/sudah diambil/)
  })

  it('seleksi ubin terkunci ditolah', () => {
    const state = makeState()
    const locked = state.tiles.find((item) => !isFreeTile(item, state.tiles))!
    const after = selectTile(state, locked.uid)
    expect(after.selected).toBeNull()
    expect(after.message.length).toBeGreaterThan(0)
  })

  it('undo mengembalikan papan, skor, dan jumlah langkah secara akurat', () => {
    const initial = makeState()
    const pair = getAvailablePairs(initial.tiles)[0]!
    const played = tryMatch(initial, pair.first, pair.second, initial.startedAt + 800)
    const undone = undoMove(played)
    expect(undone.moves).toBe(0)
    expect(undone.matchedPairs).toBe(0)
    expect(undone.score).toBe(0)
    expect(undone.tiles.map((item) => item.removed)).toEqual(initial.tiles.map((item) => item.removed))
    expect(undone.tiles.map((item) => item.typeId)).toEqual(initial.tiles.map((item) => item.typeId))
    expect(undoMove(undone).message).toMatch(/Belum ada/)
  })

  it('undo juga membatalkan pengacakan', () => {
    const initial = makeState()
    const before = initial.tiles.map((item) => item.typeId)
    const shuffled = useShuffle(initial, initial.startedAt)
    expect(shuffled.shufflesUsed).toBe(1)
    expect(shuffled.tiles.map((item) => item.typeId)).not.toEqual(before)
    const undone = undoMove(shuffled)
    expect(undone.tiles.map((item) => item.typeId)).toEqual(before)
    expect(undone.shufflesUsed).toBe(0)
  })

  it('hint menemukan pasangan yang benar-benar tersedia', () => {
    const state = makeState()
    for (const tier of ['basic', 'smart', 'expert'] as const) {
      const { state: next, hint } = useHint(state, tier)
      expect(hint).not.toBeNull()
      expect(hint?.tier).toBe(tier)
      expect(next.hintPair).toEqual([hint!.first, hint!.second])
      const matched = tryMatch(next, hint!.first, hint!.second, next.startedAt)
      expect(matched.matchedPairs).toBe(1)
    }
  })

  it('batas hint dan shuffle dihormati', () => {
    const state = { ...makeState(), maxHints: 1, maxShuffles: 1 }
    const firstHint = useHint(state)
    const secondHint = useHint(firstHint.state)
    expect(secondHint.hint).toBeNull()
    expect(secondHint.state.message).toMatch(/habis/)
    const firstShuffle = useShuffle(state)
    const secondShuffle = useShuffle(firstShuffle)
    expect(secondShuffle.shufflesUsed).toBe(1)
    expect(secondShuffle.message).toMatch(/habis/)
  })

  it('shuffle mempertahankan pasangan dan menghasilkan papan solvable', () => {
    const initial = makeState()
    const pair = getAvailablePairs(initial.tiles)[0]!
    const played = tryMatch(initial, pair.first, pair.second, initial.startedAt + 100)
    const shuffled = useShuffle(played, initial.startedAt + 200)
    expect(verifySolution(shuffled.tiles, shuffled.solution)).toBe(true)
    expect(hasAvailablePair(shuffled.tiles)).toBe(true)
    const removedBefore = played.tiles.filter((item) => item.removed).map((item) => item.uid).sort()
    const removedAfter = shuffled.tiles.filter((item) => item.removed).map((item) => item.uid).sort()
    expect(removedAfter).toEqual(removedBefore)
  })

  it('mendeteksi keadaan menang setelah pasangan terakhir', () => {
    const board = generateSolvableBoard(LAYOUTS[0]!, 'menang')
    const base = createSolitaireState({ layoutId: 'turtle', seed: 'menang' })
    let state = base
    for (const [first, second] of board.solution) {
      state = tryMatch(state, first, second, state.startedAt)
    }
    expect(state.status).toBe('won')
    expect(state.matchedPairs).toBe(72)
    expect(state.tiles.every((item) => item.removed)).toBe(true)
  })

  it('restart membuat ulang papan yang sama', () => {
    const state = makeState('restart')
    const restarted = restartGame(state)
    expect(restarted.tiles.map((item) => item.typeId)).toEqual(state.tiles.map((item) => item.typeId))
    expect(restarted.moves).toBe(0)
  })

  it('simpan dan pulihkan state melalui JSON', () => {
    const state = makeState('simpan')
    const pair = getAvailablePairs(state.tiles)[0]!
    const played = tryMatch(state, pair.first, pair.second, state.startedAt + 500)
    const saved = JSON.parse(JSON.stringify(serializeGame(played)))
    const restored = restoreGame(saved)
    expect(restored?.matchedPairs).toBe(1)
    expect(restored?.tiles.map((item) => item.typeId)).toEqual(played.tiles.map((item) => item.typeId))
  })
})

describe('strategi dan skor', () => {
  it('semua tingkat bantuan memberikan alasan bahasa Indonesia', () => {
    const state = createSolitaireState({ layoutId: 'turtle', seed: 'strategi' })
    for (const tier of ['basic', 'smart', 'expert'] as const) {
      const hint = findStrategyHint(state.tiles, tier)
      expect(hint?.reason.length).toBeGreaterThan(10)
      expect(hint?.confidence).toBeGreaterThan(0)
    }
  })

  it('skor combo meningkat dan dibatasi', () => {
    expect(matchPoints(2, 100, 'pemula', null)).toBeGreaterThan(matchPoints(1, 100, 'pemula', null))
    expect(matchPoints(20, 100, 'ahli', 60000)).toBeLessThan(10000)
  })

  it('bintang dihitung dari bantuan dan efisiensi', () => {
    const options = { hintsUsed: 0, shufflesUsed: 0, elapsedMs: 10000, timeLimitMs: null, moves: 72, pairCount: 72 }
    expect(calculateStars(options)).toBe(3)
    expect(calculateStars({ ...options, hintsUsed: 1 })).toBe(2)
    expect(calculateStars({ ...options, hintsUsed: 3, shufflesUsed: 2 })).toBe(1)
  })
})

describe('utilitas layout tambahan', () => {
  it('contoh layout kustom dapat dipakai generator', () => {
    const layout: Layout = {
      id: 'custom',
      name: 'Contoh',
      description: 'Contoh',
      positions: [
        { x: 0, y: 0, z: 0 },
        { x: 4, y: 0, z: 0 },
        { x: 0, y: 0, z: 1 },
        { x: 4, y: 0, z: 1 }
      ]
    }
    const board = generateSolvableBoard(layout, 'mini')
    expect(verifySolution(board.tiles, board.solution)).toBe(true)
  })
})
