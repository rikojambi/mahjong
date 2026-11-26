import { dailySeed } from '../engine/random'
import type { Difficulty, LevelConfig } from '../types'

export const TOTAL_LEVELS = 120

const DIFFICULTIES: readonly Difficulty[] = ['pemula', 'mudah', 'menengah', 'sulit', 'ahli']
const LAYOUT_SEQUENCE: readonly string[][] = [
  ['turtle', 'pyramid', 'fortress'],
  ['turtle', 'dragon', 'fortress', 'pyramid'],
  ['dragon', 'butterfly', 'spider', 'turtle'],
  ['spider', 'four-bridges', 'butterfly', 'dragon'],
  ['four-bridges', 'spider', 'butterfly', 'dragon', 'turtle']
]

const HINTS_BY_DIFFICULTY: Record<Difficulty, number> = {
  pemula: 5,
  mudah: 4,
  menengah: 3,
  sulit: 2,
  ahli: 1
}

const SHUFFLES_BY_DIFFICULTY: Record<Difficulty, number> = {
  pemula: 3,
  mudah: 2,
  menengah: 2,
  sulit: 1,
  ahli: 1
}

const NAMES: readonly string[] = [
  'Langkah Pertama', 'Bambu Kecil', 'Pagi Cerah', 'Taman Bunga', 'Lingkaran Awal',
  'Jalur Hijau', 'Angin Lembut', 'Naga Kecil', 'Pintu Kayu', 'Hadiah Pertama',
  'Menara Bambu', 'Hutan Pinus', 'Kolam Tenang', 'Tiga Punggawa', 'Jembatan Kayu',
  'Krisan Emas', 'Halaman Belakang', 'Lampu Kertas', 'Pasir Putih', 'Bonus Senja'
]

function difficultyForNumber(number: number): Difficulty {
  const index = Math.min(4, Math.floor((number - 1) / 24))
  return DIFFICULTIES[index]!
}

export function createLevel(number: number): LevelConfig {
  const difficulty = difficultyForNumber(number)
  const tierIndex = DIFFICULTIES.indexOf(difficulty)
  const layouts = LAYOUT_SEQUENCE[tierIndex]!
  const layoutId = layouts[(number - 1) % layouts.length]!
  const bonus = number % 10 === 0
  const timed = tierIndex > 0 && number % 3 === 0
  const timeLimitMs = timed ? Math.max(150000, 420000 - tierIndex * 45000 - (number % 7) * 5000) : null
  const nameIndex = (number - 1) % NAMES.length
  const name = bonus ? `Bonus: ${NAMES[nameIndex]}` : NAMES[nameIndex]!

  return {
    id: `level-${number}`,
    number,
    name,
    difficulty,
    layoutId,
    seed: `mhjp-level-${number}-${difficulty}-${layoutId}`,
    timeLimitMs,
    moveTarget: 72 + Math.max(0, 18 - tierIndex * 3) + (bonus ? -4 : 0),
    bonus,
    xpReward: 60 + tierIndex * 20 + (bonus ? 80 : 0),
    maxHints: HINTS_BY_DIFFICULTY[difficulty],
    maxShuffles: SHUFFLES_BY_DIFFICULTY[difficulty]
  }
}

export const LEVELS: readonly LevelConfig[] = Array.from({ length: TOTAL_LEVELS }, (_, index) => createLevel(index + 1))
export const LEVEL_BY_ID = new Map<string, LevelConfig>(LEVELS.map((level) => [level.id, level]))

export function getLevel(id: string | number): LevelConfig {
  const key = typeof id === 'number' ? `level-${id}` : id
  const level = LEVEL_BY_ID.get(key)
  if (!level) throw new Error(`Level tidak ditemukan: ${id}`)
  return level
}

export function getLevelByNumber(number: number): LevelConfig | undefined {
  return LEVELS[number - 1]
}

export function nextLevel(id: string): LevelConfig | undefined {
  const level = LEVEL_BY_ID.get(id)
  return level ? getLevelByNumber(level.number + 1) : undefined
}

export function isLevelUnlocked(
  level: LevelConfig,
  completed: ReadonlySet<string>
): boolean {
  if (level.number === 1) return true
  const previous = getLevelByNumber(level.number - 1)
  return previous ? completed.has(previous.id) : false
}

export function getQuickGameConfig(size: 'kecil' | 'sedang' | 'besar', targetSeconds: number): LevelConfig {
  const number = size === 'kecil' ? 1 : size === 'sedang' ? 2 : 3
  return {
    id: `quick-${size}-${targetSeconds}`,
    number,
    name: `Main Cepat ${size[0]!.toUpperCase()}${size.slice(1)}`,
    difficulty: size === 'kecil' ? 'pemula' : size === 'sedang' ? 'mudah' : 'menengah',
    layoutId: size === 'kecil' ? 'pyramid' : size === 'sedang' ? 'turtle' : 'four-bridges',
    seed: `quick-${size}-${targetSeconds}-${Date.now()}`,
    timeLimitMs: targetSeconds * 1000,
    moveTarget: 72 + number * 5,
    bonus: false,
    xpReward: 40 + number * 15,
    maxHints: 3,
    maxShuffles: 2
  }
}

export function getDailyChallenge(date = new Date()): LevelConfig {
  const seed = dailySeed(date)
  const layouts = ['turtle', 'dragon', 'butterfly', 'spider', 'four-bridges']
  const dayOfYear = Math.floor((date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 86400000)
  const layoutId = layouts[dayOfYear % layouts.length]!
  return {
    id: seed,
    number: dayOfYear,
    name: 'Tantangan Harian',
    difficulty: 'menengah',
    layoutId,
    seed,
    timeLimitMs: 300000,
    moveTarget: 85,
    bonus: true,
    xpReward: 150,
    maxHints: 2,
    maxShuffles: 1
  }
}
