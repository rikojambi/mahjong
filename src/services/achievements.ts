import type { GameData } from './storage'

export interface AchievementDefinition {
  id: string
  name: string
  description: string
  icon: string
  goal: number
  measure: (data: GameData) => number
}

export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  {
    id: 'first-victory',
    name: 'Kemenangan Pertama',
    description: 'Selesaikan satu papan Mahjong Solitaire.',
    icon: '🏆',
    goal: 1,
    measure: (data) => data.stats.wins
  },
  {
    id: 'speed-master',
    name: 'Dewa Kecepatan',
    description: 'Selesaikan papan dalam waktu di bawah 3 menit.',
    icon: '⚡',
    goal: 1,
    measure: (data) => data.history.filter((record) => record.result === 'menang' && record.timeMs < 180000).length
  },
  {
    id: 'perfect-match',
    name: 'Pasangan Sempurna',
    description: 'Raih 3 bintang tanpa bantuan maupun pengacakan.',
    icon: '✨',
    goal: 1,
    measure: (data) => Object.values(data.progress).filter((progress) => progress.stars === 3).length
  },
  {
    id: 'mahjong-expert',
    name: 'Ahli Mahjong',
    description: 'Selesaikan 30 level petualangan.',
    icon: '🧠',
    goal: 30,
    measure: (data) => data.stats.levelsCompleted
  },
  {
    id: 'daily-champion',
    name: 'Juara Harian',
    description: 'Selesaikan tantangan harian sebanyak 7 kali.',
    icon: '📅',
    goal: 7,
    measure: (data) => Object.keys(data.dailyClaimed).length
  },
  {
    id: 'consistency-master',
    name: 'Master Konsistensi',
    description: 'Menang 5 kali berturut-turut.',
    icon: '🔥',
    goal: 5,
    measure: (data) => data.stats.bestStreak
  },
  {
    id: 'games-100',
    name: '100 Permainan',
    description: 'Mainkan total 100 permainan.',
    icon: '🎴',
    goal: 100,
    measure: (data) => data.stats.gamesPlayed
  }
]

export function checkAchievements(data: GameData): string[] {
  const unlocked: string[] = []
  for (const achievement of ACHIEVEMENTS) {
    const value = achievement.measure(data)
    if (value >= achievement.goal && !data.achievements[achievement.id]) unlocked.push(achievement.id)
  }
  return unlocked
}

export function achievementProgress(achievement: AchievementDefinition, data: GameData): number {
  return Math.min(100, Math.round((achievement.measure(data) / achievement.goal) * 100))
}

export function levelFromXp(xp: number): number {
  return Math.floor(xp / 500) + 1
}

export function xpProgress(xp: number): number {
  return (xp % 500) / 5
}
