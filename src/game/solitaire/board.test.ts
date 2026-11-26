import { describe, expect, it } from 'vitest'
import type { SavedGame, SolitaireState } from '../types'
import {
  createSolitaireState,
  pauseTimer,
  restoreGame,
  resumeTimer,
  selectTile,
  tickTimer,
  undoMove,
  useHint,
  useShuffle
} from './board'
import { verifySolution } from './generator'

function makeState(overrides: Partial<Parameters<typeof createSolitaireState>[0]> = {}): SolitaireState {
  return createSolitaireState({
    levelId: 'test-level',
    mode: 'practice',
    layoutId: 'turtle',
    seed: 'test-board',
    difficulty: 'pemula',
    maxHints: 3,
    maxShuffles: 2,
    ...overrides
  })
}

describe('Solitaire board state', () => {
  it('jeda tidak menghitung waktu yang tidak aktif', () => {
    const initial = makeState({ startedAt: 1000 })
    const beforePause = tickTimer(initial, 6000)
    expect(beforePause.elapsedMs).toBe(5000)

    const paused = pauseTimer(beforePause, 6000)
    expect(paused.startedAt).toBe(6000)
    expect(paused.elapsedMs).toBe(5000)

    const resumed = resumeTimer(paused, 106000)
    expect(resumed.startedAt).toBe(101000)
    expect(tickTimer(resumed, 107000).elapsedMs).toBe(6000)
  })

  it('memulihkan permainan memakai waktu tersimpan, bukan lama aplikasi tertutup', () => {
    const state = makeState({ timeLimitMs: 60000, startedAt: 1000 })
    const saved: SavedGame = {
      version: 1,
      savedAt: Date.now(),
      state: { ...state, elapsedMs: 45000 }
    }

    const restored = restoreGame(saved)
    expect(restored).not.toBeNull()
    expect(restored!.elapsedMs).toBe(45000)
    expect(restored!.startedAt).toBeLessThanOrEqual(Date.now() - 45000)
    expect(restored!.startedAt).toBeGreaterThan(Date.now() - 46000)
    expect(restored!.status).toBe('playing')

    const expired = restoreGame({ ...saved, state: { ...state, elapsedMs: 65000 } })
    expect(expired!.status).toBe('lost')
    expect(expired!.elapsedMs).toBe(60000)
  })

  it('bantuan, pencocokan, acak ulang, dan undo tetap menjaga papan solvable', () => {
    let state = makeState()
    const { state: hinted, hint } = useHint(state, 'basic')
    expect(hint).not.toBeNull()
    expect(hinted.hintsUsed).toBe(1)

    state = selectTile(hinted, hint!.first)
    state = selectTile(state, hint!.second)
    expect(state.matchedPairs).toBe(1)
    expect(state.status).toBe('playing')

    const shuffled = useShuffle(state, 4242)
    expect(shuffled.shufflesUsed).toBe(1)
    expect(verifySolution(shuffled.tiles, shuffled.solution)).toBe(true)

    const undone = undoMove(shuffled)
    expect(undone.shufflesUsed).toBe(0)
    expect(undone.matchedPairs).toBe(1)
    expect(undone.tiles).toEqual(state.tiles)
    expect(undone.solution).toEqual(state.solution)
  })

  it('undo tidak mengembalikan bantuan yang sudah dipakai', () => {
    let state = makeState()
    const first = useHint(state, 'basic')
    state = selectTile(selectTile(first.state, first.hint!.first), first.hint!.second)
    expect(state.hintsUsed).toBe(1)

    const second = useHint(state, 'basic')
    expect(second.state.hintsUsed).toBe(2)
    const undone = undoMove(second.state)
    expect(undone.hintsUsed).toBe(2)
    expect(undone.matchedPairs).toBe(0)
  })
})
