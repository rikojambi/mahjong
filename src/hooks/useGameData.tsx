import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { audioService } from '../services/audio'
import { createDefaultData, loadData, saveData, type GameData } from '../services/storage'

function syncAudioSettings(data: GameData): void {
  audioService.setSfxEnabled(data.settings.sfxEnabled)
  audioService.setMusicEnabled(data.settings.musicEnabled)
  audioService.setVolume(data.settings.volume)
  if (data.settings.musicEnabled) audioService.startMusic()
  else audioService.stopMusic()
}

interface GameDataContextValue {
  data: GameData
  ready: boolean
  update: (updater: (previous: GameData) => GameData) => void
  replace: (next: GameData) => Promise<void>
}

const GameDataContext = createContext<GameDataContextValue | null>(null)

export function GameDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<GameData>(createDefaultData)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let active = true
    loadData()
      .then((loaded) => {
        if (active) {
          syncAudioSettings(loaded)
          setData(loaded)
          setReady(true)
        }
      })
      .catch(() => {
        if (active) setReady(true)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!ready) return
    void saveData(data)
  }, [data, ready])

  const update = useCallback((updater: (previous: GameData) => GameData) => {
    setData((previous) => updater(previous))
  }, [])

  const replace = useCallback(async (next: GameData) => {
    syncAudioSettings(next)
    setData(next)
    await saveData(next)
  }, [])

  const value = useMemo(() => ({ data, ready, update, replace }), [data, ready, update, replace])
  return <GameDataContext.Provider value={value}>{children}</GameDataContext.Provider>
}

export function useGameData(): GameDataContextValue {
  const context = useContext(GameDataContext)
  if (!context) throw new Error('useGameData harus dipakai di dalam GameDataProvider')
  return context
}
