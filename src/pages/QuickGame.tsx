import { useState } from 'react'
import { TopBar } from '../components/TopBar'
import { getQuickGameConfig } from '../game/levels/catalog'
import type { LevelConfig } from '../game/types'
import { useGameData } from '../hooks/useGameData'

interface QuickGameProps {
  navigate: (route: string) => void
  startLevel: (config: LevelConfig) => void
}

const SIZES = [
  { id: 'kecil' as const, label: 'Kecil', desc: 'Papan piramida, cepat selesai.', icon: '🔹' },
  { id: 'sedang' as const, label: 'Sedang', desc: 'Papan penyu klasik 144 ubin.', icon: '🔸' },
  { id: 'besar' as const, label: 'Besar', desc: 'Empat jembatan dengan lapisan banyak.', icon: '💠' }
]

const TARGETS = [120, 180, 300, 600]

export default function QuickGame({ navigate, startLevel }: QuickGameProps) {
  const { data } = useGameData()
  const [size, setSize] = useState<'kecil' | 'sedang' | 'besar'>('sedang')
  const [target, setTarget] = useState(300)
  const best = data.history
    .filter((record) => record.mode === 'quick' && record.result === 'menang')
    .reduce((max, record) => Math.max(max, record.score), 0)

  return (
    <div className="mx-auto max-w-4xl px-4 pb-12 pt-6 sm:px-6">
      <TopBar title="Quick Game" subtitle="Main cepat, pilih ukuran papan dan target waktu." onBack={() => navigate('home')} />
      <div className="panel p-6">
        <h2 className="text-lg font-black">Ukuran Papan</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {SIZES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSize(item.id)}
              className={`rounded-2xl border p-4 text-left transition ${size === item.id ? 'border-[var(--accent)] bg-[var(--accent)]/10' : 'border-white/10 bg-black/20'}`}
            >
              <span className="text-3xl">{item.icon}</span>
              <p className="mt-2 font-extrabold">{item.label}</p>
              <p className="text-xs text-[var(--text-soft)]">{item.desc}</p>
            </button>
          ))}
        </div>

        <h2 className="mt-7 text-lg font-black">Target Waktu</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {TARGETS.map((seconds) => (
            <button
              key={seconds}
              type="button"
              onClick={() => setTarget(seconds)}
              className={`btn ${target === seconds ? 'btn-primary' : 'btn-ghost'}`}
            >
              {seconds / 60} menit
            </button>
          ))}
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
          <div>
            <p className="text-xs text-[var(--text-soft)]">Rekor skor Quick Game</p>
            <p className="text-2xl font-black text-[var(--gold)]">{best.toLocaleString('id-ID')}</p>
          </div>
          <button type="button" className="btn btn-primary px-6 py-3 text-base" onClick={() => startLevel(getQuickGameConfig(size, target))}>
            ▶ Mulai Permainan
          </button>
        </div>
      </div>
    </div>
  )
}
