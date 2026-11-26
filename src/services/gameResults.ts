import { calculateStars, xpForResult } from '../game/scoring/score'
import { LEVEL_BY_ID } from '../game/levels/catalog'
import type { LevelConfig, SolitaireState } from '../game/types'
import { checkAchievements } from './achievements'
import type { GameData, GameRecord } from './storage'

export interface ApplyResultInput {
  data: GameData
  config: LevelConfig
  state: SolitaireState
  won: boolean
  mode: string
  /** Skor per pemain untuk multiplayer lokal. */
  multiplayerScores?: readonly number[]
}

export interface ApplyResultOutput {
  data: GameData
  unlocked: string[]
  xpGained: number
  stars: number
  record: GameRecord
}

export function applyGameResult({ data, config, state, won, mode, multiplayerScores }: ApplyResultInput): ApplyResultOutput {
  const pairCount = state.tiles.length / 2
  const stars = won
    ? calculateStars({
        hintsUsed: state.hintsUsed,
        shufflesUsed: state.shufflesUsed,
        elapsedMs: state.elapsedMs,
        timeLimitMs: state.timeLimitMs,
        moves: state.moves,
        pairCount
      })
    : 0
  const xpGained = won ? xpForResult(stars, config.difficulty, config.xpReward) : 0
  const record: GameRecord = {
    id: `game-${Date.now()}-${config.id}`,
    date: Date.now(),
    mode,
    levelId: config.id,
    result: won ? 'menang' : 'kalah',
    timeMs: state.elapsedMs,
    score: state.score,
    moves: state.moves,
    stars,
    pairs: state.matchedPairs
  }

  const progress = { ...data.progress }
  // Level kustom dan mode lain tidak boleh mengisi progres 120 level resmi.
  if (won && mode === 'adventure' && LEVEL_BY_ID.has(config.id)) {
    const previous = progress[config.id]
    progress[config.id] = {
      stars: Math.max(stars, previous?.stars ?? 0),
      bestTimeMs: previous?.bestTimeMs === null || previous?.bestTimeMs === undefined
        ? state.elapsedMs
        : Math.min(previous.bestTimeMs, state.elapsedMs),
      bestScore: Math.max(previous?.bestScore ?? 0, state.score),
      completed: true,
      attempts: (previous?.attempts ?? 0) + 1
    }
  }

  const bestTimeMs = won && (data.stats.bestTimeMs === null || state.elapsedMs < data.stats.bestTimeMs)
    ? state.elapsedMs
    : data.stats.bestTimeMs
  const streak = won ? data.stats.currentStreak + 1 : 0
  const next: GameData = {
    ...data,
    progress,
    stats: {
      gamesPlayed: data.stats.gamesPlayed + 1,
      wins: data.stats.wins + (won ? 1 : 0),
      totalTimeMs: data.stats.totalTimeMs + state.elapsedMs,
      totalMoves: data.stats.totalMoves + state.moves,
      matchedPairs: data.stats.matchedPairs + state.matchedPairs,
      bestTimeMs,
      bestScore: Math.max(data.stats.bestScore, state.score),
      levelsCompleted: Object.values(progress).filter((item) => item.completed).length,
      xp: data.stats.xp + xpGained,
      currentStreak: streak,
      bestStreak: Math.max(data.stats.bestStreak, streak)
    },
    history: [record, ...data.history].slice(0, 200),
    dailyClaimed: won && mode === 'daily' ? { ...data.dailyClaimed, [config.id]: true } : data.dailyClaimed,
    savedGame: null
  }

  if (multiplayerScores && multiplayerScores.length >= 2) {
    const now = Date.now()
    next.leaderboard = [
      ...multiplayerScores.map((score, index) => ({
        id: `lb-${now}-${index}`,
        player: (index === 0 ? 'Pemain 1' : 'Pemain 2') as 'Pemain 1' | 'Pemain 2',
        score,
        timeMs: state.elapsedMs,
        date: now
      })),
      ...data.leaderboard
    ].slice(0, 50)
  }

  const unlocked = checkAchievements(next)
  next.achievements = { ...next.achievements }
  for (const id of unlocked) next.achievements[id] = Date.now()
  return { data: next, unlocked, xpGained, stars, record }
}
