import { useEffect, useState, type ReactNode } from 'react'
import { useGameData } from './hooks/useGameData'
import { useHashRoute } from './hooks/useHashRoute'
import { getLevel, LEVEL_BY_ID } from './game/levels/catalog'
import type { GameMode, Layout, LevelConfig, SavedGame, SolitaireState } from './game/types'
import Home from './pages/Home'
import Adventure from './pages/Adventure'
import QuickGame from './pages/QuickGame'
import Daily from './pages/Daily'
import Multiplayer from './pages/Multiplayer'
import Classic from './pages/Classic'
import Tutorial from './pages/Tutorial'
import Stats from './pages/Stats'
import Achievements from './pages/Achievements'
import Settings from './pages/Settings'
import GamePage from './pages/Game'

interface ActiveGame {
  config: LevelConfig
  mode: GameMode
  multiplayer: boolean
  customLayout?: Layout
}

const NAV = [
  { route: 'home', label: 'Beranda', icon: '🏠' },
  { route: 'adventure', label: 'Adventure', icon: '🗺️' },
  { route: 'quick', label: 'Quick', icon: '⚡' },
  { route: 'daily', label: 'Harian', icon: '📅' },
  { route: 'multiplayer', label: 'Multiplayer', icon: '👥' },
  { route: 'classic', label: 'Klasik', icon: '🀄' },
  { route: 'tutorial', label: 'Cara Main', icon: '📖' },
  { route: 'stats', label: 'Statistik', icon: '📊' },
  { route: 'achievements', label: 'Badge', icon: '🏅' },
  { route: 'settings', label: 'Pengaturan', icon: '⚙️' }
] as const

function configFromSaved(saved: SavedGame): LevelConfig {
  const state: SolitaireState = saved.state
  const known = LEVEL_BY_ID.get(state.levelId)
  if (known) return known
  return {
    id: state.levelId,
    number: state.levelNumber,
    name: state.levelId.startsWith('quick') ? 'Main Cepat' : state.levelId.startsWith('daily') ? 'Tantangan Harian' : 'Permainan Kustom',
    difficulty: state.difficulty,
    layoutId: state.layoutId,
    seed: state.seedLabel ?? state.seed,
    timeLimitMs: state.timeLimitMs,
    moveTarget: state.moveTarget,
    bonus: false,
    xpReward: 60,
    maxHints: state.maxHints,
    maxShuffles: state.maxShuffles
  }
}

export default function App() {
  const { route, navigate } = useHashRoute()
  const { data, ready } = useGameData()
  const [activeGame, setActiveGame] = useState<ActiveGame | null>(null)

  useEffect(() => {
    const settings = data.settings
    const root = document.documentElement
    const resolvedTheme = settings.theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
      : settings.theme
    root.dataset.theme = resolvedTheme
    root.dataset.background = settings.background
    root.dataset.animation = settings.animationSpeed
    root.dataset.colorblind = String(settings.colorblind)
  }, [data.settings])

  // Jika halaman dimuat ulang langsung di #/game, sambung kembali game tersimpan.
  useEffect(() => {
    if (route !== 'game' || activeGame || !ready || !data.savedGame) return
    const saved = data.savedGame
    const config = configFromSaved(saved)
    setActiveGame({
      config,
      mode: saved.state.mode,
      multiplayer: false,
      customLayout: saved.state.customLayout
    })
  }, [route, activeGame, ready, data.savedGame])

  const startLevel = (config: LevelConfig, customLayout?: Layout, mode: GameMode = 'adventure') => {
    setActiveGame({ config, mode, multiplayer: false, customLayout })
    navigate('game')
  }

  const startMode = (config: LevelConfig, mode: GameMode) => {
    setActiveGame({ config, mode, multiplayer: false })
    navigate('game')
  }

  const startMultiplayer = () => {
    const config = getLevel(1)
    setActiveGame({ config, mode: 'multiplayer', multiplayer: true })
    navigate('game')
  }

  const continueGame = () => {
    if (!data.savedGame) return
    const config = configFromSaved(data.savedGame)
    setActiveGame({
      config,
      mode: data.savedGame.state.mode,
      multiplayer: false,
      customLayout: data.savedGame.state.customLayout
    })
    navigate('game')
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="text-5xl animate-pulse">🀄</div>
          <p className="mt-3 font-bold text-[var(--text-soft)]">Menyiapkan papan Mahjong…</p>
        </div>
      </div>
    )
  }

  let content: ReactNode
  switch (route) {
    case 'adventure':
      content = <Adventure navigate={navigate} startLevel={(config, layout) => startLevel(config, layout)} />
      break
    case 'quick':
      content = <QuickGame navigate={navigate} startLevel={(config) => startMode(config, 'quick')} />
      break
    case 'daily':
      content = <Daily navigate={navigate} startLevel={(config) => startMode(config, 'daily')} />
      break
    case 'multiplayer':
      content = <Multiplayer navigate={navigate} start={startMultiplayer} />
      break
    case 'classic':
      content = <Classic navigate={navigate} />
      break
    case 'tutorial':
      content = <Tutorial onBack={() => navigate('home')} onStartPractice={() => startMode(getLevel(1), 'practice')} />
      break
    case 'stats':
      content = <Stats navigate={navigate} />
      break
    case 'achievements':
      content = <Achievements navigate={navigate} />
      break
    case 'settings':
      content = <Settings navigate={navigate} />
      break
    case 'game':
      content = activeGame ? (
        <GamePage
          key={`${activeGame.config.id}-${activeGame.mode}-${activeGame.multiplayer}`}
          config={activeGame.config}
          mode={activeGame.mode}
          multiplayer={activeGame.multiplayer}
          customLayout={activeGame.customLayout}
          onExit={() => navigate('home')}
          onNext={() => {
            const next = LEVEL_BY_ID.get(activeGame.config.id)
            const nextNumber = next ? next.number + 1 : 1
            const nextConfig = getLevel(Math.min(120, Math.max(1, nextNumber)))
            startLevel(nextConfig)
          }}
        />
      ) : <Adventure navigate={navigate} startLevel={(config, layout) => startLevel(config, layout)} />
      break
    default:
      content = (
        <Home
          navigate={navigate}
          startLevel={(config) => startMode(config, 'adventure')}
          startDaily={(config) => startMode(config, 'daily')}
          continueGame={continueGame}
        />
      )
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-[1000] border-b border-white/10 bg-[var(--bg)]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <button type="button" onClick={() => navigate('home')} className="flex items-center gap-2 font-black">
            <span className="text-2xl">🀄</span>
            <span className="hidden sm:inline">Mahjong Pro <span className="text-[var(--accent)]">Indonesia</span></span>
            <span className="sm:hidden">Mahjong Pro</span>
          </button>
          <nav className="hidden flex-wrap items-center gap-1 lg:flex" aria-label="Navigasi utama">
            {NAV.map((item) => (
              <button
                key={item.route}
                type="button"
                onClick={() => navigate(item.route)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${route === item.route ? 'bg-[var(--accent)]/20 text-[var(--accent)]' : 'text-[var(--text-soft)] hover:text-[var(--text)]'}`}
              >
                {item.icon} {item.label}
              </button>
            ))}
          </nav>
          <button type="button" className="btn btn-ghost px-3 py-2 text-sm" onClick={() => navigate('settings')}>⚙️</button>
        </div>
      </header>

      <main>{content}</main>

      <nav className="fixed bottom-0 left-0 right-0 z-[1000] flex gap-1 overflow-x-auto border-t border-white/10 bg-[var(--bg)]/95 px-2 py-2 backdrop-blur-xl lg:hidden" aria-label="Navigasi bawah">
        {NAV.map((item) => (
          <button
            key={item.route}
            type="button"
            onClick={() => navigate(item.route)}
            className={`flex min-w-14 shrink-0 flex-col items-center rounded-lg px-1 py-1 text-[10px] font-bold ${route === item.route ? 'text-[var(--accent)]' : 'text-[var(--text-soft)]'}`}
          >
            <span className="text-lg">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
      <div className="h-16 lg:hidden" />
    </div>
  )
}
