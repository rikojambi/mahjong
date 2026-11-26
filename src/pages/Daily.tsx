import { TopBar } from '../components/TopBar'
import { getDailyChallenge } from '../game/levels/catalog'
import { getLayout } from '../game/solitaire/layouts'
import type { LevelConfig } from '../game/types'
import { useGameData } from '../hooks/useGameData'
import { formatTime } from '../utils/format'

interface DailyProps {
  navigate: (route: string) => void
  startLevel: (config: LevelConfig) => void
}

export default function Daily({ navigate, startLevel }: DailyProps) {
  const { data } = useGameData()
  const challenge = getDailyChallenge()
  const claimed = Boolean(data.dailyClaimed[challenge.id])
  const history = data.history.find((record) => record.levelId === challenge.id && record.result === 'menang')
  const layout = getLayout(challenge.layoutId)

  return (
    <div className="mx-auto max-w-3xl px-4 pb-12 pt-6 sm:px-6">
      <TopBar title="Tantangan Harian" subtitle="Satu papan khusus setiap hari, mengikuti tanggal lokal perangkat Anda." onBack={() => navigate('home')} />
      <div className="panel relative overflow-hidden p-6 sm:p-8">
        <div className="absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[var(--gold)]/10 blur-3xl" />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-3">
            <span className="chip">📅 {new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(new Date())}</span>
            {claimed && <span className="chip text-[var(--accent)]">✅ Selesai hari ini</span>}
          </div>
          <h2 className="mt-5 text-3xl font-black">Tantangan Hari Ini</h2>
          <p className="mt-2 text-[var(--text-soft)]">
            Selesaikan layout <strong>{layout.name}</strong> dalam waktu {formatTime(challenge.timeLimitMs)} dan maksimal {challenge.moveTarget} langkah. Hadiah {challenge.xpReward} XP plus pencapaian Daily Champion.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Info label="Layout" value={layout.name} />
            <Info label="Target waktu" value={formatTime(challenge.timeLimitMs)} />
            <Info label="Target langkah" value={String(challenge.moveTarget)} />
            <Info label="Hadiah XP" value={String(challenge.xpReward)} />
          </div>
          {history && (
            <p className="mt-4 text-sm font-bold text-[var(--accent)]">
              Sudah diselesaikan dengan skor {history.score.toLocaleString('id-ID')} dalam {formatTime(history.timeMs)}.
            </p>
          )}
          <button type="button" className="btn btn-primary mt-7 px-6 py-3 text-base" onClick={() => startLevel(challenge)}>
            {claimed ? '🔁 Main Lagi' : '▶ Mulai Tantangan'}
          </button>
        </div>
      </div>
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="panel-soft p-3">
      <p className="text-[10px] uppercase tracking-widest text-[var(--text-soft)]">{label}</p>
      <p className="truncate text-sm font-black">{value}</p>
    </div>
  )
}
