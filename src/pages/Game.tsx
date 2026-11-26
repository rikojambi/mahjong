import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MahjongBoard } from '../components/MahjongBoard'
import { Modal } from '../components/Modal'
import { TopBar } from '../components/TopBar'
import {
  createSolitaireState,
  pauseTimer,
  restoreGame,
  restartGame,
  resumeTimer,
  selectTile,
  serializeGame,
  tickTimer,
  undoMove,
  useHint,
  useShuffle
} from '../game/solitaire/board'
import { getBoardDifficulty } from '../game/solitaire/strategy'
import { getTileDefinition } from '../game/engine/tiles'
import type { GameMode, Layout, LevelConfig, SolitaireState } from '../game/types'
import { DIFFICULTY_LABELS } from '../game/scoring/score'
import { useGameData } from '../hooks/useGameData'
import { audioService } from '../services/audio'
import { applyGameResult } from '../services/gameResults'
import { ACHIEVEMENTS } from '../services/achievements'
import { formatTime } from '../utils/format'

interface GamePageProps {
  config: LevelConfig
  mode: GameMode
  onExit: () => void
  onNext?: () => void
  multiplayer?: boolean
  customLayout?: Layout
}

interface PlayerScore {
  name: 'Pemain 1' | 'Pemain 2'
  score: number
  turns: number
}

const INITIAL_PLAYERS: readonly PlayerScore[] = [
  { name: 'Pemain 1', score: 0, turns: 0 },
  { name: 'Pemain 2', score: 0, turns: 0 }
]

interface ResultInfo {
  won: boolean
  stars: number
  xp: number
  unlocked: string[]
}

export default function GamePage({ config, mode, onExit, onNext, multiplayer = false, customLayout }: GamePageProps) {
  const { data, update, ready } = useGameData()
  const dataRef = useRef(data)
  dataRef.current = data

  const [state, setState] = useState<SolitaireState>(() => {
    const saved = data.savedGame
    if (saved && saved.state.levelId === config.id && saved.state.status === 'playing' && !multiplayer) {
      const restored = restoreGame(saved)
      if (restored) return restored
    }
    return createSolitaireState({
      levelId: config.id,
      mode,
      layoutId: config.layoutId,
      layout: config.layoutId === 'custom' ? customLayout : undefined,
      seed: config.seed,
      levelNumber: config.number,
      difficulty: config.difficulty,
      timeLimitMs: multiplayer && data.settings.multiplayerTimeAttack ? 180000 : config.timeLimitMs,
      moveTarget: config.moveTarget,
      maxHints: config.maxHints,
      maxShuffles: config.maxShuffles
    })
  })

  const [paused, setPaused] = useState(false)
  const [confirmExit, setConfirmExit] = useState(false)
  const [confirmRestart, setConfirmRestart] = useState(false)
  const [result, setResult] = useState<ResultInfo | null>(null)
  const [showCombo, setShowCombo] = useState(0)
  const [hintText, setHintText] = useState('')
  const [players, setPlayers] = useState<PlayerScore[]>(INITIAL_PLAYERS.map((player) => ({ ...player })))
  const [activePlayer, setActivePlayer] = useState(0)
  const playerHistory = useRef<Array<{ players: PlayerScore[]; active: number }>>([])
  const recorded = useRef(false)
  const stateRef = useRef(state)
  stateRef.current = state

  const handleExit = useCallback(() => {
    if (state.status === 'playing') {
      const snapshot = serializeGame(state)
      update((previous) => ({ ...previous, savedGame: snapshot }))
    }
    onExit()
  }, [state, update, onExit])

  const togglePause = useCallback(() => {
    const next = !paused
    setState((previous) => (next ? pauseTimer(previous) : resumeTimer(previous)))
    setPaused(next)
  }, [paused])

  const difficulty = useMemo(() => getBoardDifficulty(state.tiles), [state.tiles])
  const remainingTime = state.timeLimitMs === null ? null : Math.max(0, state.timeLimitMs - state.elapsedMs)

  useEffect(() => {
    audioService.setSfxEnabled(data.settings.sfxEnabled)
    audioService.setMusicEnabled(data.settings.musicEnabled)
    audioService.setVolume(data.settings.volume)
    if (data.settings.musicEnabled) audioService.startMusic()
    else audioService.stopMusic()
  }, [data.settings.sfxEnabled, data.settings.musicEnabled, data.settings.volume])

  useEffect(() => {
    if (paused || state.status !== 'playing' || result) return
    const id = window.setInterval(() => setState((previous) => tickTimer(previous)), 1000)
    return () => window.clearInterval(id)
  }, [paused, state.status, result])

  useEffect(() => {
    const onVisibility = () => {
      if (!document.hidden || paused || result || confirmExit || confirmRestart || state.status !== 'playing') return
      setState((previous) => pauseTimer(previous))
      setPaused(true)
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [paused, state.status, result, confirmExit, confirmRestart])

  useEffect(() => {
    if (!ready || state.status !== 'playing' || multiplayer) return
    const id = window.setTimeout(() => {
      update((previous) => ({ ...previous, savedGame: serializeGame(state) }))
    }, 400)
    return () => window.clearTimeout(id)
  }, [state, ready, update, multiplayer])

  // Simpan langkah terakhir ketika papan ditutup, termasuk saat keluar cepat.
  useEffect(() => () => {
    if (stateRef.current.status !== 'playing') return
    const snapshot = serializeGame(stateRef.current)
    update((previous) => ({ ...previous, savedGame: snapshot }))
  }, [update])

  useEffect(() => {
    if (state.status === 'playing' || recorded.current || !ready) return
    recorded.current = true
    const outcome = applyGameResult({
      data: dataRef.current,
      config,
      state,
      won: state.status === 'won',
      mode,
      multiplayerScores: multiplayer ? players.map((player) => player.score) : undefined
    })
    update(() => outcome.data)
    setResult({
      won: state.status === 'won',
      stars: outcome.stars,
      xp: outcome.xpGained,
      unlocked: outcome.unlocked
    })
    if (state.status === 'won') audioService.play('win')
    else audioService.play('invalid')
    if (outcome.unlocked.length > 0) window.setTimeout(() => audioService.play('achievement'), 500)
  }, [state.status, state, config, mode, multiplayer, players, ready, update])

  useEffect(() => {
    if (state.combo < 2) return
    setShowCombo(state.combo)
    const id = window.setTimeout(() => setShowCombo(0), 1100)
    return () => window.clearTimeout(id)
  }, [state.combo])

  const handleTileClick = useCallback((uid: string) => {
    if (paused || state.status !== 'playing') return
    audioService.unlock()
    const before = state
    const next = selectTile(before, uid)
    if (next === before) return
    setState(next)
    if (next.score > before.score) {
      audioService.play(next.combo >= 2 ? 'combo' : 'match')
      if (multiplayer) {
        playerHistory.current.push({ players: players.map((player) => ({ ...player })), active: activePlayer })
        setPlayers((previous) =>
          previous.map((player, index) =>
            index === activePlayer
              ? { ...player, score: player.score + (next.score - before.score), turns: player.turns + 1 }
              : player
          )
        )
        setActivePlayer((previous) => (previous + 1) % 2)
      }
    } else if (next.matchedPairs === before.matchedPairs && next.selected !== before.selected) {
      audioService.play('click')
    }
    if (next.message.includes('terkunci') || next.message.includes('terhalang') || next.message.includes('tertutup')) {
      audioService.play('invalid')
    }
  }, [paused, state, multiplayer, players, activePlayer])

  const handleHint = useCallback(() => {
    if (paused || state.status !== 'playing') return
    audioService.unlock()
    const { state: next, hint } = useHint(state, data.settings.hintTier)
    setState(next)
    setHintText(hint?.reason ?? next.message)
    if (hint) audioService.play('click')
    else audioService.play('invalid')
  }, [paused, state, data.settings.hintTier])

  const handleShuffle = useCallback(() => {
    if (paused || state.status !== 'playing') return
    audioService.unlock()
    const next = useShuffle(state)
    if (next.shufflesUsed > state.shufflesUsed) audioService.play('match')
    else audioService.play('invalid')
    setState(next)
  }, [paused, state])

  const handleUndo = useCallback(() => {
    if (paused || state.status !== 'playing') return
    const next = undoMove(state)
    if (next.moves < state.moves || next.shufflesUsed < state.shufflesUsed) {
      const previousMp = playerHistory.current.pop()
      if (previousMp && multiplayer) {
        setPlayers(previousMp.players)
        setActivePlayer(previousMp.active)
      }
      audioService.play('click')
    } else {
      audioService.play('invalid')
    }
    setState(next)
    setHintText('')
  }, [paused, state, multiplayer])

  const handleRestart = useCallback(() => {
    setConfirmRestart(false)
    recorded.current = false
    setResult(null)
    setPaused(false)
    setPlayers(INITIAL_PLAYERS.map((player) => ({ ...player })))
    setActivePlayer(0)
    playerHistory.current = []
    setState(restartGame(state))
  }, [state])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
      if (confirmExit || confirmRestart || result) return
      if (event.key === 'Escape') togglePause()
      if (!data.settings.keyboardHints) return
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        handleUndo()
      }
      if (event.key.toLowerCase() === 'h') handleHint()
      if (event.key.toLowerCase() === 'r') handleShuffle()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleHint, handleShuffle, handleUndo, togglePause, result, confirmExit, confirmRestart, data.settings.keyboardHints])

  const winner = players[0]!.score === players[1]!.score ? null : players[0]!.score > players[1]!.score ? players[0]! : players[1]!

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-10 pt-5 sm:px-6">
      <TopBar
        title={config.name}
        subtitle={`${DIFFICULTY_LABELS[config.difficulty]} · Level ${config.number} · ${difficulty.label}`}
        onBack={() => setConfirmExit(true)}
        actions={
          <>
            <span className="chip">🎴 {state.matchedPairs * 2}/{state.tiles.length}</span>
            <span className="chip">⏱ {formatTime(remainingTime ?? state.elapsedMs)}</span>
            <span className="chip">⭐ {state.score.toLocaleString('id-ID')}</span>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="relative panel p-3 sm:p-4">
          <MahjongBoard
            tiles={state.tiles}
            selected={state.selected}
            hintPair={state.hintPair}
            settings={data.settings}
            keyboardEnabled={data.settings.keyboardHints}
            onTileClick={handleTileClick}
          />
          {showCombo >= 2 && (
            <div key={showCombo} className="animate-combo pointer-events-none absolute left-1/2 top-16 z-[1500] text-3xl font-black text-[var(--gold)]">
              COMBO ×{showCombo}
            </div>
          )}
          {paused && (
            <div className="absolute inset-0 z-[1400] flex flex-col items-center justify-center gap-4 rounded-2xl bg-black/75 backdrop-blur-md">
              <div className="text-4xl">⏸</div>
              <h2 className="text-2xl font-black">Permainan Dijeda</h2>
              <p className="text-sm text-[var(--text-soft)]">Waktu tidak berjalan saat jeda.</p>
              <button type="button" className="btn btn-primary" onClick={togglePause}>Lanjutkan</button>
            </div>
          )}
        </div>

        <aside className="flex flex-col gap-3">
          <div className="panel p-4">
            <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-[var(--text-soft)]">Kontrol</h2>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn btn-ghost" onClick={handleUndo} disabled={state.history.length === 0 || state.status !== 'playing'}>↶ Undo</button>
              <button type="button" className="btn btn-ghost" onClick={handleHint} disabled={state.hintsUsed >= state.maxHints || state.status !== 'playing'}>
                💡 Bantuan <span className="text-xs opacity-70">{state.maxHints - state.hintsUsed}</span>
              </button>
              <button type="button" className="btn btn-ghost" onClick={handleShuffle} disabled={state.shufflesUsed >= state.maxShuffles || state.status !== 'playing'}>
                🔀 Acak <span className="text-xs opacity-70">{state.maxShuffles - state.shufflesUsed}</span>
              </button>
              <button type="button" className="btn btn-ghost" onClick={togglePause}>
                {paused ? '▶ Lanjut' : '⏸ Jeda'}
              </button>
              <button type="button" className="btn btn-ghost col-span-2" onClick={() => setConfirmRestart(true)}>⟳ Mulai Ulang</button>
            </div>
            <p className="mt-3 min-h-[2.5rem] text-xs leading-relaxed text-[var(--text-soft)]" aria-live="polite">
              {hintText || state.message}
            </p>
          </div>

          <div className="panel p-4 text-sm">
            <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-[var(--text-soft)]">Statistik Sesi</h2>
            <dl className="space-y-2">
              <div className="flex justify-between"><dt>Langkah</dt><dd className="font-bold">{state.moves}</dd></div>
              <div className="flex justify-between"><dt>Combo maksimal</dt><dd className="font-bold">×{state.maxCombo}</dd></div>
              <div className="flex justify-between"><dt>Pasangan bebas</dt><dd className="font-bold">{difficulty.pairCount}</dd></div>
              <div className="flex justify-between"><dt>Lapisan</dt><dd className="font-bold">{difficulty.layers}</dd></div>
              <div className="flex justify-between"><dt>Tingkat papan</dt><dd className="font-bold">{difficulty.label}</dd></div>
            </dl>
          </div>

          {multiplayer && (
            <div className="panel p-4">
              <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-[var(--text-soft)]">Skor Kompetisi</h2>
              <div className="space-y-2">
                {players.map((player, index) => (
                  <div
                    key={player.name}
                    className={`rounded-xl border p-3 ${index === activePlayer ? 'border-[var(--gold)] bg-[var(--gold)]/10' : 'border-white/10'}`}
                  >
                    <div className="flex justify-between text-sm font-bold">
                      <span>{index === activePlayer ? '▶ ' : ''}{player.name}</span>
                      <span>{player.score.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="text-xs text-[var(--text-soft)]">{player.turns} giliran</div>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-[var(--text-soft)]">Giliran berganti setelah setiap pasangan berhasil.</p>
            </div>
          )}

          {state.hintPair && (
            <div className="panel-soft p-3 text-xs text-[var(--text-soft)]">
              Lihat ubin berkedip kuning: itu pasangan yang disarankan.
              {state.hintPair.map((uid) => {
                const tile = state.tiles.find((item) => item.uid === uid)
                return tile ? <span key={uid} className="ml-1 font-bold text-[var(--text)]">{getTileDefinition(tile.typeId).label},</span> : null
              })}
            </div>
          )}
        </aside>
      </div>

      <Modal
        open={confirmExit}
        title="Keluar dari permainan?"
        onClose={() => setConfirmExit(false)}
        actions={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmExit(false)}>Batal</button>
            <button type="button" className="btn btn-primary" onClick={handleExit}>Ya, Keluar</button>
          </>
        }
      >
        Progres level ini akan disimpan otomatis dan dapat dilanjutkan nanti.
      </Modal>

      <Modal
        open={confirmRestart}
        title="Mulai ulang papan?"
        onClose={() => setConfirmRestart(false)}
        actions={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmRestart(false)}>Batal</button>
            <button type="button" className="btn btn-primary" onClick={handleRestart}>Mulai Ulang</button>
          </>
        }
      >
        Semua langkah, combo, dan bantuan pada papan ini akan direset.
      </Modal>

      <Modal open={result !== null} title={result?.won ? 'Selamat! Papan Selesai' : 'Permainan Berakhir'}>
        {result && (
          <div className="space-y-3 text-center">
            {result.won && <div className="text-5xl">🏆</div>}
            {result.won && <div className="text-2xl font-black text-[var(--gold)]">{'★'.repeat(result.stars)}{'☆'.repeat(3 - result.stars)}</div>}
            <p>Skor akhir: <strong>{state.score.toLocaleString('id-ID')}</strong></p>
            <p>Waktu: {formatTime(state.elapsedMs)} · Langkah: {state.moves}</p>
            {result.xp > 0 && <p className="font-bold text-[var(--accent)]">+{result.xp} XP diperoleh</p>}
            {multiplayer && winner && <p className="font-bold">Pemenang: {winner.name}</p>}
            {result.unlocked.length > 0 && (
              <div className="rounded-xl border border-[var(--gold)]/40 bg-[var(--gold)]/10 p-3">
                <p className="font-bold">Pencapaian baru:</p>
                {result.unlocked.map((id) => {
                  const achievement = ACHIEVEMENTS.find((item) => item.id === id)
                  return <p key={id}>{achievement?.icon} {achievement?.name ?? id}</p>
                })}
              </div>
            )}
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <button type="button" className="btn btn-ghost" onClick={handleExit}>Kembali ke Menu</button>
              <button type="button" className="btn btn-primary" onClick={handleRestart}>Main Lagi</button>
              {result.won && onNext && <button type="button" className="btn btn-gold" onClick={onNext}>Level Berikutnya →</button>}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
