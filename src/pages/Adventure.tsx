import { useMemo, useState } from 'react'
import { TopBar } from '../components/TopBar'
import { CUSTOM_LAYOUT_EXAMPLE, parseCustomLayout } from '../game/solitaire/layouts'
import { DIFFICULTY_LABELS } from '../game/scoring/score'
import { LEVELS, isLevelUnlocked } from '../game/levels/catalog'
import type { Difficulty, Layout, LevelConfig } from '../game/types'
import { useGameData } from '../hooks/useGameData'
import { formatTime } from '../utils/format'

interface AdventureProps {
  navigate: (route: string) => void
  startLevel: (config: LevelConfig, layout?: Layout) => void
}

const FILTERS: ReadonlyArray<'semua' | Difficulty> = ['semua', 'pemula', 'mudah', 'menengah', 'sulit', 'ahli']

export default function Adventure({ navigate, startLevel }: AdventureProps) {
  const { data } = useGameData()
  const [filter, setFilter] = useState<'semua' | Difficulty>('semua')
  const [customOpen, setCustomOpen] = useState(false)
  const [customJson, setCustomJson] = useState(CUSTOM_LAYOUT_EXAMPLE)
  const [customError, setCustomError] = useState('')

  const completed = useMemo(() => new Set(Object.entries(data.progress).filter(([, value]) => value.completed).map(([id]) => id)), [data.progress])
  const levels = useMemo(() => LEVELS.filter((level) => filter === 'semua' || level.difficulty === filter), [filter])

  const startCustom = () => {
    try {
      const layout = parseCustomLayout(customJson, 'Layout Kustom Pemain')
      setCustomError('')
      const config: LevelConfig = {
        id: `custom-${Date.now()}`,
        number: 0,
        name: layout.name,
        difficulty: 'menengah',
        layoutId: 'custom',
        seed: `custom-${Date.now()}`,
        timeLimitMs: null,
        moveTarget: layout.positions.length / 2 + 10,
        bonus: false,
        xpReward: 50,
        maxHints: 5,
        maxShuffles: 3
      }
      startLevel(config, layout)
    } catch (error) {
      setCustomError(error instanceof Error ? error.message : 'Layout tidak valid.')
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6">
      <TopBar
        title="Adventure Mode"
        subtitle="120 level, lima tingkat kesulitan, unlock bertahap, dan level bonus."
        onBack={() => navigate('home')}
        actions={<button type="button" className="btn btn-primary" onClick={() => startLevel(LEVELS.find((level) => isLevelUnlocked(level, completed)) ?? LEVELS[0]!)}>
          ▶ Lanjutkan Level
        </button>}
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {FILTERS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={`btn ${filter === item ? 'btn-primary' : 'btn-ghost'} px-4 py-2 text-sm`}
          >
            {item === 'semua' ? 'Semua' : DIFFICULTY_LABELS[item]}
          </button>
        ))}
        <button type="button" className="btn btn-ghost px-4 py-2 text-sm" onClick={() => setCustomOpen((value) => !value)}>
          🛠 Layout Kustom
        </button>
      </div>

      {customOpen && (
        <div className="panel mb-6 animate-fade-up p-5">
          <h2 className="text-lg font-black">Buat Layout Sendiri</h2>
          <p className="mt-1 text-sm text-[var(--text-soft)]">
            Masukkan array posisi <code>{'{ x, y, z }'}</code> dalam satuan setengah ubin. Jumlah posisi harus genap, maksimal 152, dan tidak duplikat. Papan tetap dibangkitkan dengan solusi valid.
          </p>
          <textarea
            value={customJson}
            onChange={(event) => setCustomJson(event.target.value)}
            rows={8}
            className="mt-3 w-full rounded-xl border border-white/10 bg-black/30 p-3 font-mono text-xs text-[var(--text)]"
            aria-label="JSON layout kustom"
          />
          {customError && <p className="mt-2 text-sm font-bold text-red-400">{customError}</p>}
          <button type="button" className="btn btn-primary mt-3" onClick={startCustom}>Mainkan Layout Ini</button>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
        {levels.map((level) => {
          const progress = data.progress[level.id]
          const unlocked = isLevelUnlocked(level, completed)
          return (
            <button
              key={level.id}
              type="button"
              disabled={!unlocked}
              onClick={() => startLevel(level)}
              className={`panel flex min-h-[104px] flex-col items-center justify-center gap-1 p-2 text-center transition-transform hover:-translate-y-1
                ${unlocked ? '' : 'cursor-not-allowed opacity-40'}
                ${progress?.completed ? 'border-[var(--accent)]/60' : ''}`}
              title={unlocked ? level.name : 'Selesaikan level sebelumnya untuk membuka'}
            >
              <span className="text-2xl">{!unlocked ? '🔒' : level.bonus ? '🎁' : progress?.completed ? '✅' : '🎴'}</span>
              <span className="text-sm font-black">{level.number}</span>
              <span className="text-[10px] text-[var(--text-soft)]">{DIFFICULTY_LABELS[level.difficulty]}</span>
              <span className="text-xs text-[var(--gold)]">
                {progress ? '★'.repeat(progress.stars) + '☆'.repeat(3 - progress.stars) : '☆☆☆'}
              </span>
              {progress?.bestTimeMs !== null && progress?.bestTimeMs !== undefined && (
                <span className="text-[10px] text-[var(--text-soft)]">{formatTime(progress.bestTimeMs)}</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
