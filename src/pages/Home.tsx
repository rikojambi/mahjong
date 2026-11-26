import { getDailyChallenge, getLevelByNumber, LEVELS } from '../game/levels/catalog'
import { ACHIEVEMENTS, levelFromXp, xpProgress } from '../services/achievements'
import { useGameData } from '../hooks/useGameData'
import { formatNumber, formatTime } from '../utils/format'
import type { LevelConfig } from '../game/types'

interface HomeProps {
  navigate: (route: string) => void
  startLevel: (config: LevelConfig) => void
  startDaily: (config: LevelConfig) => void
  continueGame: () => void
}

const MENU = [
  { route: 'adventure', icon: '🗺️', title: 'Adventure Mode', desc: '120 level bertahap dengan bintang dan unlock.' },
  { route: 'classic', icon: '🀄', title: 'Classic Mahjong', desc: 'Lawan tiga AI dengan Chow, Pung, Kong, dan Mahjong.' },
  { route: 'daily', icon: '📅', title: 'Daily Challenge', desc: 'Papan baru setiap hari, hadiah XP, dan pencapaian.' },
  { route: 'quick', icon: '⚡', title: 'Quick Game', desc: 'Pilih ukuran papan dan target waktu.' },
  { route: 'multiplayer', icon: '👥', title: 'Multiplayer Lokal', desc: 'Dua pemain bergantian dalam satu perangkat.' },
  { route: 'tutorial', icon: '📖', title: 'Cara Bermain', desc: 'Tutorial interaktif 10 langkah berbahasa Indonesia.' },
  { route: 'stats', icon: '📊', title: 'Statistik', desc: 'Rekor, rata-rata, dan riwayat permainan.' },
  { route: 'achievements', icon: '🏅', title: 'Achievement', desc: 'Kumpulkan badge dan naikkan level pemain.' },
  { route: 'settings', icon: '⚙️', title: 'Pengaturan', desc: 'Tema, audio, aksesibilitas, dan backup data.' }
] as const

export default function Home({ navigate, startLevel, startDaily, continueGame }: HomeProps) {
  const { data } = useGameData()
  const stats = data.stats
  const unlockedCount = ACHIEVEMENTS.filter((item) => data.achievements[item.id]).length
  const completedLevels = Object.values(data.progress).filter((item) => item.completed).length
  const lastCompleted = LEVELS.find((level) => !data.progress[level.id]?.completed) ?? LEVELS[LEVELS.length - 1]!
  const nextLevel = getLevelByNumber(lastCompleted.number) ?? lastCompleted
  const daily = getDailyChallenge()
  const playerLevel = levelFromXp(stats.xp)

  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6">
      <section className="panel relative overflow-hidden p-6 sm:p-9">
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[var(--accent)]/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <span className="chip">🀄 Mahjong Pro Indonesia</span>
            <h1 className="mt-4 text-4xl font-black leading-tight tracking-tight sm:text-6xl">
                Main Mahjong yang <span className="text-[var(--accent)]">enak,</span> cepat, dan selalu bisa dilanjutkan.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[var(--text-soft)] sm:text-lg">
              Solitaire dengan papan dijamin bisa diselesaikan, tutorial interaktif, 120 level, tantangan harian,
              serta mode klasik melawan AI. Berjalan offline tanpa akun.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" className="btn btn-primary px-6 py-3 text-base" onClick={() => startLevel(nextLevel)}>
                ▶ Play Now · Level {nextLevel.number}
              </button>
              {data.savedGame && (
                <button type="button" className="btn btn-ghost px-6 py-3 text-base" onClick={continueGame}>
                  ⏯ Lanjutkan Permainan
                </button>
              )}
              <button type="button" className="btn btn-ghost px-6 py-3 text-base" onClick={() => navigate('tutorial')}>
                📖 Cara Bermain
              </button>
            </div>
          </div>
          <div className="panel-soft w-full max-w-sm p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[var(--text-soft)]">Level Pemain</p>
                <p className="text-4xl font-black text-[var(--gold)]">{playerLevel}</p>
              </div>
              <div className="text-right text-xs text-[var(--text-soft)]">
                <p>{formatNumber(stats.xp)} XP</p>
                <p>{Math.round(xpProgress(stats.xp))}% ke level berikutnya</p>
              </div>
            </div>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-black/30">
              <div className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--gold)]" style={{ width: `${xpProgress(stats.xp)}%` }} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-center text-xs">
              <div className="rounded-xl bg-black/20 p-2"><strong className="block text-lg">{stats.wins}</strong>Kemenangan</div>
              <div className="rounded-xl bg-black/20 p-2"><strong className="block text-lg">{completedLevels}/120</strong>Level selesai</div>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-black">Dashboard</h2>
          <span className="text-xs text-[var(--text-soft)]">Data tersimpan otomatis di perangkat</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <DashboardCard label="Level terakhir" value={`#${nextLevel.number}`} icon="🎯" />
          <DashboardCard label="Total kemenangan" value={formatNumber(stats.wins)} icon="🏆" />
          <DashboardCard label="Total permainan" value={formatNumber(stats.gamesPlayed)} icon="🎮" />
          <DashboardCard label="Waktu tercepat" value={formatTime(stats.bestTimeMs)} icon="⏱" />
          <DashboardCard label="Skor terbaik" value={formatNumber(stats.bestScore)} icon="⭐" />
          <DashboardCard label="Ubin dicocokkan" value={formatNumber(stats.matchedPairs)} icon="🀄" />
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-black">Menu Utama</h2>
          <button type="button" className="btn btn-gold" onClick={() => startDaily(daily)}>📅 Kerjakan Tantangan Hari Ini</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MENU.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => navigate(item.route)}
              className="panel group flex items-start gap-4 p-5 text-left transition-transform duration-200 hover:-translate-y-1 hover:border-[var(--accent)]/50"
            >
              <span className="text-3xl" aria-hidden="true">{item.icon}</span>
              <span>
                <span className="block text-base font-extrabold">{item.title}</span>
                <span className="mt-1 block text-sm leading-snug text-[var(--text-soft)]">{item.desc}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="panel mt-8 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black">Progres Pencapaian</h2>
            <p className="text-sm text-[var(--text-soft)]">{unlockedCount} dari {ACHIEVEMENTS.length} badge terbuka</p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={() => navigate('achievements')}>Lihat Semua</button>
        </div>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-black/30">
          <div className="h-full rounded-full bg-[var(--gold)]" style={{ width: `${(unlockedCount / ACHIEVEMENTS.length) * 100}%` }} />
        </div>
      </section>
    </div>
  )
}

function DashboardCard({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="stat-card">
      <div className="text-2xl">{icon}</div>
      <p className="mt-2 text-xs text-[var(--text-soft)]">{label}</p>
      <p className="truncate text-xl font-black">{value}</p>
    </div>
  )
}
