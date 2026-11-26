import { TopBar } from '../components/TopBar'
import { useGameData } from '../hooks/useGameData'
import { formatDate, formatNumber, formatTime } from '../utils/format'

interface MultiplayerProps {
  navigate: (route: string) => void
  start: () => void
}

export default function Multiplayer({ navigate, start }: MultiplayerProps) {
  const { data, update } = useGameData()
  const leaderboard = [...data.leaderboard].sort((a, b) => b.score - a.score).slice(0, 10)

  return (
    <div className="mx-auto max-w-5xl px-4 pb-12 pt-6 sm:px-6">
      <TopBar title="Multiplayer Lokal" subtitle="Dua pemain bergantian memakai satu perangkat." onBack={() => navigate('home')} />

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="panel p-6">
          <h2 className="text-xl font-black">Aturan Permainan</h2>
          <ul className="mt-4 space-y-2 text-sm leading-relaxed text-[var(--text-soft)]">
            <li>① Pemain 1 dan Pemain 2 bergantian setiap kali berhasil mencocokkan pasangan.</li>
            <li>② Poin dihitung dari kecepatan, combo, dan tingkat kesulitan papan.</li>
            <li>③ Pemain dengan skor tertinggi di akhir permainan menjadi pemenang.</li>
            <li>④ Mode waktu membatasi pertandingan menjadi 3 menit.</li>
            <li>⑤ Semua hasil tersimpan di leaderboard lokal perangkat ini.</li>
          </ul>
          <div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-4">
            <label className="flex items-center justify-between gap-4">
              <span>
                <span className="block font-bold">Mode kompetisi waktu</span>
                <span className="text-xs text-[var(--text-soft)]">Waktu habis = pertandingan berakhir.</span>
              </span>
              <input
                type="checkbox"
                checked={data.settings.multiplayerTimeAttack}
                onChange={(event) => update((previous) => ({
                  ...previous,
                  settings: { ...previous.settings, multiplayerTimeAttack: event.target.checked }
                }))}
                className="h-6 w-6 accent-[var(--accent)]"
              />
            </label>
          </div>
          <button type="button" className="btn btn-primary mt-6 w-full py-3 text-base" onClick={start}>
            ▶ Mulai Pertandingan
          </button>
        </section>

        <section className="panel p-6">
          <h2 className="text-xl font-black">Leaderboard Lokal</h2>
          {leaderboard.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--text-soft)]">Belum ada pertandingan. Skor akan muncul di sini setelah permainan selesai.</p>
          ) : (
            <div className="mt-4 space-y-2">
              {leaderboard.map((entry, index) => (
                <div key={entry.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/20 p-3 text-sm">
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-center font-black text-[var(--gold)]">{index + 1}</span>
                    <div>
                      <p className="font-bold">{entry.player}</p>
                      <p className="text-[10px] text-[var(--text-soft)]">{formatDate(entry.date)} · {formatTime(entry.timeMs)}</p>
                    </div>
                  </div>
                  <span className="font-black">{formatNumber(entry.score)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="panel mt-5 p-5">
        <h2 className="font-black">Siap untuk Online?</h2>
        <p className="mt-1 text-sm text-[var(--text-soft)]">
          Arsitektur multiplayer online belum diaktifkan karena tidak ada server yang tersedia. Fitur yang ditampilkan di sini seluruhnya berjalan lokal dan tetap bisa dimainkan offline.
        </p>
      </div>
    </div>
  )
}
