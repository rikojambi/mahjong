import { TopBar } from '../components/TopBar'
import { useGameData } from '../hooks/useGameData'
import { formatDate, formatNumber, formatTime } from '../utils/format'

interface StatsProps {
  navigate: (route: string) => void
}

export default function Stats({ navigate }: StatsProps) {
  const { data } = useGameData()
  const stats = data.stats
  const winRate = stats.gamesPlayed === 0 ? 0 : Math.round((stats.wins / stats.gamesPlayed) * 100)
  const avgTime = stats.gamesPlayed === 0 ? 0 : stats.totalTimeMs / stats.gamesPlayed
  const avgMoves = stats.gamesPlayed === 0 ? 0 : stats.totalMoves / stats.gamesPlayed

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 pt-6 sm:px-6">
      <TopBar title="Statistik" subtitle="Semua progres tersimpan lokal di perangkat ini." onBack={() => navigate('home')} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <Card label="Total permainan" value={formatNumber(stats.gamesPlayed)} icon="🎮" />
        <Card label="Total kemenangan" value={formatNumber(stats.wins)} icon="🏆" />
        <Card label="Persentase menang" value={`${winRate}%`} icon="📈" />
        <Card label="Rata-rata waktu" value={formatTime(avgTime)} icon="⏱" />
        <Card label="Rekor waktu tercepat" value={formatTime(stats.bestTimeMs)} icon="⚡" />
        <Card label="Rata-rata langkah" value={avgMoves.toFixed(1)} icon="👣" />
        <Card label="Level terselesaikan" value={`${stats.levelsCompleted}/120`} icon="🗺️" />
        <Card label="Pasangan ditemukan" value={formatNumber(stats.matchedPairs)} icon="🀄" />
        <Card label="Skor terbaik" value={formatNumber(stats.bestScore)} icon="⭐" />
        <Card label="Total XP" value={formatNumber(stats.xp)} icon="✨" />
        <Card label="Streak saat ini" value={String(stats.currentStreak)} icon="🔥" />
        <Card label="Streak terbaik" value={String(stats.bestStreak)} icon="🌟" />
      </div>

      <section className="panel mt-8 p-5">
        <h2 className="text-lg font-black">Riwayat Permainan</h2>
        {data.history.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--text-soft)]">Belum ada riwayat. Mulai permainan pertama Anda!</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wider text-[var(--text-soft)]">
                <tr><th className="pb-2">Tanggal</th><th>Mode</th><th>Level</th><th>Hasil</th><th>Waktu</th><th>Langkah</th><th>Skor</th></tr>
              </thead>
              <tbody>
                {data.history.slice(0, 40).map((record) => (
                  <tr key={record.id} className="border-t border-white/10">
                    <td className="py-2 pr-2">{formatDate(record.date)}</td>
                    <td className="capitalize">{record.mode}</td>
                    <td>{record.levelId}</td>
                    <td className={record.result === 'menang' ? 'font-bold text-[var(--accent)]' : 'text-red-400'}>
                      {record.result === 'menang' ? `${'★'.repeat(record.stars)}` : 'Kalah'}
                    </td>
                    <td>{formatTime(record.timeMs)}</td>
                    <td>{record.moves}</td>
                    <td className="font-bold">{formatNumber(record.score)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

function Card({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="stat-card">
      <span className="text-2xl">{icon}</span>
      <p className="mt-2 text-xs text-[var(--text-soft)]">{label}</p>
      <p className="truncate text-xl font-black">{value}</p>
    </div>
  )
}
