import { idbClear, idbGet, idbGetAll, idbSet } from '../database/idb'
import type { SavedGame } from '../game/types'

export interface Settings {
  theme: 'light' | 'dark' | 'system'
  background: 'aurora' | 'jade' | 'midnight' | 'sunset'
  tileTheme: 'ivory' | 'jade' | 'neon'
  animationSpeed: 'off' | 'cepat' | 'normal' | 'lambat'
  tileSize: 'normal' | 'besar' | 'sangat-besar'
  colorblind: boolean
  keyboardHints: boolean
  hintTier: 'basic' | 'smart' | 'expert'
  sfxEnabled: boolean
  musicEnabled: boolean
  volume: number
  multiplayerTimeAttack: boolean
}

export interface LevelProgress {
  stars: number
  bestTimeMs: number | null
  bestScore: number
  completed: boolean
  attempts: number
}

export interface GameRecord {
  id: string
  date: number
  mode: string
  levelId: string
  result: 'menang' | 'kalah'
  timeMs: number
  score: number
  moves: number
  stars: number
  pairs: number
}

export interface LeaderboardEntry {
  id: string
  player: 'Pemain 1' | 'Pemain 2'
  score: number
  timeMs: number
  date: number
}

export interface GameData {
  settings: Settings
  progress: Record<string, LevelProgress>
  stats: {
    gamesPlayed: number
    wins: number
    totalTimeMs: number
    totalMoves: number
    matchedPairs: number
    bestTimeMs: number | null
    bestScore: number
    levelsCompleted: number
    xp: number
    currentStreak: number
    bestStreak: number
  }
  achievements: Record<string, number>
  dailyClaimed: Record<string, boolean>
  leaderboard: LeaderboardEntry[]
  history: GameRecord[]
  savedGame: SavedGame | null
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'dark',
  background: 'aurora',
  tileTheme: 'ivory',
  animationSpeed: 'normal',
  tileSize: 'normal',
  colorblind: false,
  keyboardHints: true,
  hintTier: 'smart',
  sfxEnabled: true,
  musicEnabled: false,
  volume: 0.6,
  multiplayerTimeAttack: false
}

export function createDefaultData(): GameData {
  return {
    settings: { ...DEFAULT_SETTINGS },
    progress: {},
    stats: {
      gamesPlayed: 0,
      wins: 0,
      totalTimeMs: 0,
      totalMoves: 0,
      matchedPairs: 0,
      bestTimeMs: null,
      bestScore: 0,
      levelsCompleted: 0,
      xp: 0,
      currentStreak: 0,
      bestStreak: 0
    },
    achievements: {},
    dailyClaimed: {},
    leaderboard: [],
    history: [],
    savedGame: null
  }
}

const KEYS = {
  settings: 'settings',
  progress: 'progress',
  stats: 'stats',
  achievements: 'achievements',
  dailyClaimed: 'daily-claimed',
  leaderboard: 'leaderboard',
  history: 'history',
  savedGame: 'saved-game'
} as const

export async function loadData(): Promise<GameData> {
  const fallback = createDefaultData()
  const [settings, progress, stats, achievements, dailyClaimed, leaderboard, history, savedGame] = await Promise.all([
    idbGet<Settings>(KEYS.settings),
    idbGet<Record<string, LevelProgress>>(KEYS.progress),
    idbGet<GameData['stats']>(KEYS.stats),
    idbGet<Record<string, number>>(KEYS.achievements),
    idbGet<Record<string, boolean>>(KEYS.dailyClaimed),
    idbGet<LeaderboardEntry[]>(KEYS.leaderboard),
    idbGet<GameRecord[]>(KEYS.history),
    idbGet<SavedGame>(KEYS.savedGame)
  ])
  return {
    settings: { ...fallback.settings, ...settings },
    progress: progress ?? fallback.progress,
    stats: { ...fallback.stats, ...stats },
    achievements: achievements ?? fallback.achievements,
    dailyClaimed: dailyClaimed ?? fallback.dailyClaimed,
    leaderboard: leaderboard ?? fallback.leaderboard,
    history: history ?? fallback.history,
    savedGame: savedGame ?? null
  }
}

export async function saveData(data: GameData): Promise<void> {
  await Promise.all([
    idbSet(KEYS.settings, data.settings),
    idbSet(KEYS.progress, data.progress),
    idbSet(KEYS.stats, data.stats),
    idbSet(KEYS.achievements, data.achievements),
    idbSet(KEYS.dailyClaimed, data.dailyClaimed),
    idbSet(KEYS.leaderboard, data.leaderboard),
    idbSet(KEYS.history, data.history),
    data.savedGame ? idbSet(KEYS.savedGame, data.savedGame) : idbSet(KEYS.savedGame, null)
  ])
}

export async function exportData(): Promise<string> {
  const all = await idbGetAll()
  const payload = { app: 'mahjong-pro-indonesia', version: 1, exportedAt: Date.now(), data: all }
  return JSON.stringify(payload, null, 2)
}

export async function importData(json: string): Promise<GameData> {
  const validation = validateBackup(json)
  if (!validation.valid) throw new Error(validation.message)
  const parsed = JSON.parse(json) as { data: Record<string, unknown> }
  const data = parsed.data
  await idbClear()
  await Promise.all(Object.entries(data).map(([key, value]) => idbSet(key, value)))
  return loadData()
}

export async function resetData(): Promise<GameData> {
  await idbClear()
  const fresh = createDefaultData()
  await saveData(fresh)
  return fresh
}

const BACKUP_SHAPES: Record<string, 'object' | 'array' | 'nullable'> = {
  settings: 'object',
  progress: 'object',
  stats: 'object',
  achievements: 'object',
  'daily-claimed': 'object',
  leaderboard: 'array',
  history: 'array',
  'saved-game': 'nullable'
}

export function validateBackup(json: string): { valid: boolean; message: string } {
  try {
    const parsed: unknown = JSON.parse(json)
    if (typeof parsed !== 'object' || parsed === null) throw new Error()
    const candidate = parsed as { app?: unknown; version?: unknown; data?: unknown }
    if (candidate.app !== 'mahjong-pro-indonesia' || candidate.version !== 1 || typeof candidate.data !== 'object' || candidate.data === null || Array.isArray(candidate.data)) {
      return { valid: false, message: 'Bukan backup Mahjong Pro Indonesia yang didukung.' }
    }
    const data = candidate.data as Record<string, unknown>
    for (const [key, shape] of Object.entries(BACKUP_SHAPES)) {
      const value = data[key]
      if (shape === 'nullable') {
        if (value !== null && (typeof value !== 'object' || Array.isArray(value))) {
          return { valid: false, message: `Isi backup ${key} tidak dikenal.` }
        }
      } else if (shape === 'array') {
        if (!Array.isArray(value)) return { valid: false, message: `Isi backup ${key} tidak dikenal.` }
      } else if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        return { valid: false, message: `Isi backup ${key} tidak dikenal.` }
      }
    }
    return { valid: true, message: 'Backup valid dan siap dipulihkan.' }
  } catch {
    return { valid: false, message: 'JSON tidak dapat dibaca.' }
  }
}
