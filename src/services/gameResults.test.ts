import { describe, expect, it } from 'vitest'
import { createSolitaireState } from '../game/solitaire/board'
import { getDailyChallenge, getLevel } from '../game/levels/catalog'
import type { LevelConfig, SolitaireState } from '../game/types'
import { applyGameResult } from './gameResults'
import { createDefaultData } from './storage'

function wonState(levelId: string): SolitaireState {
  return {
    ...createSolitaireState({ levelId, layoutId: 'turtle', seed: `hasil-${levelId}` }),
    status: 'won',
    matchedPairs: 72,
    moves: 72,
    elapsedMs: 120000,
    score: 15000
  }
}

describe('pencatatan hasil permainan', () => {
  it('hanya level katalog yang menambah progres petualangan', () => {
    const data = createDefaultData()
    const customConfig: LevelConfig = {
      ...getLevel(1),
      id: 'custom-123',
      name: 'Layout Kustom'
    }
    const custom = applyGameResult({
      data,
      config: customConfig,
      state: wonState(customConfig.id),
      won: true,
      mode: 'adventure'
    })
    expect(custom.data.progress['custom-123']).toBeUndefined()
    expect(custom.data.stats.levelsCompleted).toBe(0)

    const official = applyGameResult({
      data,
      config: getLevel(1),
      state: wonState('level-1'),
      won: true,
      mode: 'adventure'
    })
    expect(official.data.progress['level-1']?.completed).toBe(true)
    expect(official.data.stats.levelsCompleted).toBe(1)
    expect(official.unlocked).toContain('first-victory')
    expect(official.data.achievements['first-victory']).toBeGreaterThan(0)
  })

  it('menandai klaim harian hanya bila mode daily', () => {
    const data = createDefaultData()
    const daily = getDailyChallenge()
    const result = applyGameResult({
      data,
      config: daily,
      state: wonState(daily.id),
      won: true,
      mode: 'daily'
    })
    expect(result.data.dailyClaimed[daily.id]).toBe(true)
    expect(Object.keys(result.data.progress)).toHaveLength(0)
  })
})
