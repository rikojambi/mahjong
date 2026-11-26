import { TopBar } from '../components/TopBar'
import { ACHIEVEMENTS, achievementProgress, levelFromXp, xpProgress } from '../services/achievements'
import { useGameData } from '../hooks/useGameData'
import { formatDate, formatNumber } from '../utils/format'

interface AchievementsProps {
  navigate: (route: string) => void
}

export default function Achievements({ navigate }: AchievementsProps) {
  const { data } = useGameData()
  const unlocked = ACHIEVEMENTS.filter((item) => data.achievements[item.id]).length

  return (
    <div className="mx-auto max-w-5xl px-4 pb-12 pt-6 sm:px-6">
      <TopBar title="Achievement" subtitle="Kumpulkan badge, dapatkan XP, dan naikkan level pemain." onBack={() => navigate('home')} />

      <div className="panel mb-6 flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--text-soft)]">Level Pemain</p>
          <p className="text-4xl font-black text-[var(--gold)]">{levelFromXp(data.stats.xp)}</p>
          <p className="text-sm text-[var(--text-soft)]">{formatNumber(data.stats.xp)} XP · {unlocked}/{ACHIEVEMENTS.length} badge</p>
        </div>
        <div className="w-full max-w-xs">
          <div className="h-3 overflow-hidden rounded-full bg-black/30">
            <div className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--gold)]" style={{ width: `${xpProgress(data.stats.xp)}%` }} />
          </div>
          <p className="mt-2 text-right text-xs text-[var(--text-soft)]">{Math.round(xpProgress(data.stats.xp))}% menuju level berikutnya</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {ACHIEVEMENTS.map((achievement) => {
          const unlockedAt = data.achievements[achievement.id]
          const progress = achievementProgress(achievement, data)
          return (
            <div key={achievement.id} className={`panel p-5 ${unlockedAt ? 'border-[var(--gold)]/50' : 'opacity-75'}`}>
              <div className="flex items-start gap-4">
                <span className={`text-4xl ${unlockedAt ? '' : 'grayscale'}`}>{achievement.icon}</span>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-black">{achievement.name}</h2>
                    {unlockedAt ? (
                      <span className="chip text-[var(--accent)]">✓ {formatDate(unlockedAt)}</span>
                    ) : (
                      <span className="chip">Belum terbuka</span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-[var(--text-soft)]">{achievement.description}</p>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/30">
                    <div className="h-full rounded-full bg-[var(--gold)]" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="mt-1 text-right text-xs text-[var(--text-soft)]">{progress}%</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
