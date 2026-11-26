import type { Difficulty } from '../types'

export const DIFFICULTY_ORDER: Record<Difficulty, number> = {
  pemula: 0,
  mudah: 1,
  menengah: 2,
  sulit: 3,
  ahli: 4
}

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  pemula: 'Pemula',
  mudah: 'Mudah',
  menengah: 'Menengah',
  sulit: 'Sulit',
  ahli: 'Ahli'
}

/** Skor satu pasangan: memperhatikan combo, kecepatan, dan kesulitan. */
export function matchPoints(
  combo: number,
  sinceLastMatchMs: number,
  difficulty: Difficulty,
  timeLimitMs: number | null
): number {
  const base = 100 + DIFFICULTY_ORDER[difficulty] * 15
  const comboMultiplier = Math.min(3, 1 + Math.max(0, combo - 1) * 0.25)
  const seconds = Math.max(0, Math.floor(sinceLastMatchMs / 1000))
  const speedBonus = Math.max(0, 60 - seconds * 5)
  const timePressure = timeLimitMs === null ? 0 : 20
  return Math.round((base + speedBonus + timePressure) * comboMultiplier)
}

export function winBonus(
  elapsedMs: number,
  moves: number,
  pairCount: number,
  timeLimitMs: number | null,
  difficulty: Difficulty
): number {
  const speedFactor = timeLimitMs === null
    ? Math.max(0, 3000 - Math.floor(elapsedMs / 1000) * 20)
    : Math.max(0, Math.floor((timeLimitMs - elapsedMs) / 1000) * 25)
  const efficiency = Math.max(0, pairCount * 2 - moves) * 30
  return Math.round((500 + speedFactor + efficiency) * (1 + DIFFICULTY_ORDER[difficulty] * 0.2))
}

/** Bintang 1–3 berdasarkan bantuan yang dipakai dan ketepatan waktu/langkah. */
export function calculateStars(options: {
  hintsUsed: number
  shufflesUsed: number
  elapsedMs: number
  timeLimitMs: number | null
  moves: number
  pairCount: number
}): 1 | 2 | 3 {
  const aids = options.hintsUsed + options.shufflesUsed
  const efficient = options.moves <= options.pairCount + Math.max(2, Math.floor(options.pairCount * 0.1))
  const onTime = options.timeLimitMs === null || options.elapsedMs <= options.timeLimitMs
  if (aids === 0 && onTime && efficient) return 3
  if (aids <= 2 && onTime) return 2
  return 1
}

export function xpForResult(stars: number, difficulty: Difficulty, baseXp: number): number {
  return Math.round(baseXp * (0.6 + stars * 0.2) * (1 + DIFFICULTY_ORDER[difficulty] * 0.15))
}
