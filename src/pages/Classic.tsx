import { useCallback, useEffect, useState } from 'react'
import { TopBar } from '../components/TopBar'
import { TileFace } from '../components/TileFace'
import { getTileDefinition } from '../game/engine/tiles'
import {
  aiTakeTurn,
  claimTile,
  createClassicGame,
  discardTile,
  drawTile,
  getClaims,
  passClaims
} from '../game/classic'
import type { ClaimOption, ClassicState, Meld } from '../game/classic'
import { useGameData } from '../hooks/useGameData'
import { audioService } from '../services/audio'

interface ClassicProps {
  navigate: (route: string) => void
}

const RULES = [
  'Setiap pemain mendapat 13 ubin dari 136 ubin (34 jenis × 4 salinan).',
  'Pada giliran, ambil satu ubin dari dinding lalu buang satu ubin dari tangan.',
  'Chow hanya bisa diklaim oleh pemain berikutnya dan membentuk tiga ubin berurutan dalam satu suit.',
  'Pung adalah tiga ubin identik; Kong adalah empat ubin identik. Keduanya bisa diklaim siapa saja.',
  'Mahjong tercapai bila tangan terdiri dari empat set dan satu pasangan.',
  'Skor dihitung dari nilai dasar, jenis set, bonus naga/angin, dan bonus menang dengan draw sendiri.',
  'Tiga lawan Anda adalah AI lokal yang mengambil keputusan dengan heuristik, tanpa internet.',
  'Bila Anda memiliki klaim sah, AI menunggu sampai Anda mengambil klaim atau memilih Lewati Klaim.'
]

export default function Classic({ navigate }: ClassicProps) {
  const { data } = useGameData()
  const [state, setState] = useState<ClassicState>(() => createClassicGame(`klasik-${Date.now()}`))
  const [showRules, setShowRules] = useState(false)
  const human = state.players[0]!
  const isHumanTurn = state.currentPlayer === 0
  const claims = state.phase === 'claiming' ? getClaims(state, 0) : []

  useEffect(() => {
    if (state.phase === 'finished') return
    // Klaim manusia diprioritaskan; AI baru bergerak setelah manusia memilih.
    if (state.phase === 'claiming' && getClaims(state, 0).length > 0) return
    const active = state.players[state.currentPlayer]
    const aiHasClaim = state.phase === 'claiming' && state.players.some((player) => player.isAI && getClaims(state, player.id).length > 0)
    if (!active?.isAI && !aiHasClaim) return
    const id = window.setTimeout(() => {
      setState((previous) => aiTakeTurn(previous))
      audioService.play('click')
    }, 750)
    return () => window.clearTimeout(id)
  }, [state])

  const doDraw = useCallback(() => {
    audioService.unlock()
    setState((previous) => drawTile(previous))
    audioService.play('click')
  }, [])

  const doDiscard = useCallback((uid: string) => {
    audioService.unlock()
    setState((previous) => discardTile(previous, 0, uid))
    audioService.play('click')
  }, [])

  const doClaim = useCallback((option: ClaimOption) => {
    audioService.unlock()
    setState((previous) => claimTile(previous, 0, option))
    audioService.play(option.kind === 'mahjong' ? 'win' : 'match')
  }, [])

  const doPass = useCallback(() => {
    setState((previous) => passClaims(previous))
    audioService.play('invalid')
  }, [])

  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6">
      <TopBar
        title="Classic Mahjong"
        subtitle="Empat pemain, tiga AI, dan aturan sederhana yang jelas."
        onBack={() => navigate('home')}
        actions={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setShowRules((value) => !value)}>📖 Tutorial Aturan</button>
            <button type="button" className="btn btn-primary" onClick={() => setState(createClassicGame(`klasik-${Date.now()}`))}>⟳ Game Baru</button>
          </>
        }
      />

      {showRules && (
        <section className="panel mb-5 animate-fade-up p-5">
          <h2 className="text-lg font-black">Tutorial Aturan Klasik</h2>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-[var(--text-soft)]">
            {RULES.map((rule) => <li key={rule}>{rule}</li>)}
          </ol>
          <p className="mt-3 text-xs text-[var(--text-soft)]">
            Aturan memakai konfigurasi sederhana: skor dasar {state.config.baseScore}, Chow {state.config.chowScore},
            Pung {state.config.pungScore}, Kong {state.config.kongScore}, kemenangan +{state.config.winBonus},
            dan draw sendiri +{state.config.selfDrawBonus}.
          </p>
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          <div className="panel p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-black">Tangan Anda</h2>
              <span className="chip">Dinding: {state.wall.length} ubin</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {human.hand.map((tile) => {
                const definition = getTileDefinition(tile.typeId)
                const canDiscard = state.phase === 'discarding' && isHumanTurn
                return (
                  <button
                    key={tile.uid}
                    type="button"
                    disabled={!canDiscard}
                    onClick={() => doDiscard(tile.uid)}
                    title={canDiscard ? `Buang ${definition.label}` : definition.label}
                    className="tile-3d flex h-[74px] w-[58px] items-center justify-center rounded-lg border transition hover:-translate-y-1 disabled:hover:translate-y-0"
                  >
                    <TileFace typeId={tile.typeId} className="h-[86%] w-[86%]" />
                  </button>
                )
              })}
            </div>
            {human.melds.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--text-soft)]">Set Anda</p>
                <div className="flex flex-wrap gap-2">
                  {human.melds.map((meld, index) => <MeldView key={index} meld={meld} />)}
                </div>
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {state.phase === 'drawing' && isHumanTurn && (
                <button type="button" className="btn btn-primary" onClick={doDraw}>🀄 Ambil Ubin</button>
              )}
              {state.phase === 'discarding' && isHumanTurn && (
                <span className="chip">Ketuk ubin di tangan untuk membuangnya</span>
              )}
              {claims.length > 0 && (
                <>
                  {claims.map((option, index) => (
                    <button key={`${option.kind}-${index}`} type="button" className="btn btn-gold" onClick={() => doClaim(option)}>
                      {option.label}
                    </button>
                  ))}
                  <button type="button" className="btn btn-ghost" onClick={doPass}>Lewati Klaim</button>
                </>
              )}
              {state.phase === 'claiming' && claims.length === 0 && <span className="chip">Menunggu klaim AI…</span>}
            </div>
          </div>

          <div className="panel p-4">
            <h2 className="mb-3 font-black">Buangan Terakhir</h2>
            {state.lastDiscard ? (
              <div className="tile-3d flex h-[82px] w-[64px] items-center justify-center rounded-lg border">
                <TileFace typeId={state.lastDiscard.typeId} className="h-[86%] w-[86%]" />
              </div>
            ) : <p className="text-sm text-[var(--text-soft)]">Belum ada ubin yang dibuang.</p>}
            <p className="mt-3 text-xs text-[var(--text-soft)]">Total buangan: {state.discards.length}</p>
          </div>
        </div>

        <aside className="space-y-3">
          <div className="panel p-4">
            <h2 className="mb-3 font-black">Pemain</h2>
            <div className="space-y-2">
              {state.players.map((player) => (
                <div key={player.id} className={`rounded-xl border p-3 ${state.currentPlayer === player.id ? 'border-[var(--accent)] bg-[var(--accent)]/10' : 'border-white/10'}`}>
                  <div className="flex justify-between text-sm font-bold">
                    <span>{state.currentPlayer === player.id && state.phase !== 'finished' ? '▶ ' : ''}{player.name}</span>
                    <span>{player.score.toLocaleString('id-ID')}</span>
                  </div>
                  <p className="text-[11px] text-[var(--text-soft)]">
                    {player.isAI ? 'AI' : 'Anda'} · {player.hand.length} ubin · {player.melds.length} set
                  </p>
                  {player.melds.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {player.melds.map((meld, index) => (
                        <span key={index} className="rounded bg-black/30 px-1.5 py-0.5 text-[10px]">{meld.kind}</span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="panel p-4">
            <h2 className="mb-2 font-black">Status</h2>
            <p className="text-sm leading-relaxed text-[var(--text-soft)]" aria-live="polite">{state.message}</p>
            {state.phase === 'finished' && (
              <div className="mt-3 rounded-xl border border-[var(--gold)]/40 bg-[var(--gold)]/10 p-3 text-center">
                <p className="text-2xl">🏆</p>
                <p className="font-black">
                  {state.winner === null ? 'Permainan selesai tanpa pemenang' : `${state.players[state.winner]!.name} menang!`}
                </p>
              </div>
            )}
          </div>
          <div className="panel-soft p-3 text-xs text-[var(--text-soft)]">
            Preferensi audio Anda: efek {data.settings.sfxEnabled ? 'aktif' : 'mati'}, musik {data.settings.musicEnabled ? 'aktif' : 'mati'}.
          </div>
        </aside>
      </div>
    </div>
  )
}

function MeldView({ meld }: { meld: Meld }) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/20 p-2 text-center">
      <p className="mb-1 text-[10px] font-bold uppercase text-[var(--gold)]">{meld.kind}</p>
      <div className="flex gap-1">
        {meld.tiles.map((tile) => (
          <div key={tile.uid} className="tile-3d flex h-10 w-8 items-center justify-center rounded">
            <TileFace typeId={tile.typeId} className="h-10 w-8" />
          </div>
        ))}
      </div>
    </div>
  )
}
