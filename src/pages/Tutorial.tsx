import { useEffect, useMemo, useState } from 'react'
import {
  createSolitaireState,
  getAvailablePairsForState,
  selectTile,
  tryMatch,
  useHint,
  useShuffle
} from '../game/solitaire/board'
import { getTileDefinition, GROUP_LABELS, TILE_DEFINITIONS } from '../game/engine/tiles'
import { isFreeTile, lockReason } from '../game/engine/geometry'
import { matchPoints } from '../game/scoring/score'
import { TUTORIAL_STEPS } from '../game/tutorial/content'
import type { TutorialStep, TutorialVisual } from '../game/tutorial/content'
import type { Layout, SolitaireState, StrategyHint, TileGroup } from '../game/types'

interface TutorialProps {
  onStartPractice?: () => void
  onBack?: () => void
}

interface QuizQuestion {
  question: string
  options: readonly string[]
  answer: number
  correctExplanation: string
  wrongExplanation: string
}

interface DemoBoardProps {
  state: SolitaireState
  onTileClick: (uid: string) => void
  caption?: string
}

interface ActionBarProps {
  state: SolitaireState
  onPick: () => void
  onMatch: () => void
  onHint: () => void
  onShuffle: () => void
  onReset: () => void
  hintLabel?: string
}

const DEMO_LAYOUT_FLAT: Layout = {
  id: 'custom',
  name: 'Papan mini datar',
  description: 'Empat ubin, dua pasangan, semua mudah dibaca.',
  positions: [
    { x: 0, y: 0, z: 0 },
    { x: 2, y: 0, z: 0 },
    { x: 0, y: 2, z: 0 },
    { x: 2, y: 2, z: 0 }
  ]
}

const DEMO_LAYOUT_STACKED: Layout = {
  id: 'custom',
  name: 'Papan mini bertingkat',
  description: 'Dua ubin bawah sengaja dikunci oleh ubin atas.',
  positions: [
    { x: 0, y: 0, z: 0 },
    { x: 2, y: 0, z: 0 },
    { x: 4, y: 0, z: 0 },
    { x: 1, y: 0, z: 1 }
  ]
}

const GROUP_GLYPHS: Record<TileGroup, string> = {
  bamboo: '🎋',
  dots: '🔵',
  characters: '🀄',
  winds: '🧭',
  dragons: '🐉',
  flowers: '🌸',
  seasons: '🍂'
}

const VISUAL_LABELS: Record<TutorialVisual, string> = {
  intro: 'Pengenalan',
  tiles: 'Kenalan ubin',
  select: 'Memilih ubin',
  match: 'Memasangkan',
  free: 'Bebas & terkunci',
  hint: 'Tombol bantuan',
  shuffle: 'Acak ulang',
  strategy: 'Strategi',
  score: 'Perhitungan skor',
  mistakes: 'Kesalahan umum'
}

const TIER_LABELS: Record<StrategyHint['tier'], string> = {
  basic: 'Dasar',
  smart: 'Pintar',
  expert: 'Ahli'
}

const DEMO_CAPTIONS: Partial<Record<TutorialVisual, string>> = {
  select: 'Ketuk ubin bebas atau tekan Pilih. Ubin yang dipilih akan menyala.',
  match: 'Tekan Cocokkan, atau pilih dua ubin identik satu per satu.',
  free: 'Dua ubin di bawah terkunci. Ambil pasangan bebas untuk membukanya.',
  hint: 'Tekan Bantuan untuk menyorot pasangan dan membaca alasannya.',
  shuffle: 'Tekan Acak Ulang untuk menyusun ulang ubin yang masih ada.',
  strategy: 'Coba bandingkan saran Dasar, Pintar, dan Ahli pada papan yang sama.'
}

const CONTOK_SKOR_COMBO = matchPoints(2, 1200, 'pemula', null)
const CONTOK_SKOR_PERTAMA = matchPoints(1, 1200, 'pemula', null)

const QUIZ_QUESTIONS: readonly QuizQuestion[] = [
  {
    question: 'Kapan dua ubin boleh diambil?',
    options: [
      'Keduanya bebas dan gambarnya identik',
      'Keduanya berada di lapisan paling atas',
      'Warnanya sama walaupun angkanya berbeda'
    ],
    answer: 0,
    correctExplanation: 'Benar. Syaratnya dua ubin identik dan keduanya bebas.',
    wrongExplanation: 'Belum tepat. Syaratnya dua ubin identik dan keduanya bebas, bukan sekadar berada di atas.'
  },
  {
    question: 'Apa yang biasanya terjadi setelah sebuah pasangan diambil?',
    options: [
      'Papan langsung kosong',
      'Ubin di sekitarnya bisa terbuka',
      'Jumlah bantuan bertambah'
    ],
    answer: 1,
    correctExplanation: 'Benar. Mengambil pasangan sering membuka ubin yang sebelumnya terkunci.',
    wrongExplanation: 'Belum tepat. Mengambil pasangan tidak mengosongkan papan sekaligus dan tidak menambah bantuan.'
  },
  {
    question: 'Apa yang sebaiknya dilakukan bila tidak ada pasangan bebas?',
    options: [
      'Menekan tombol bantuan berkali-kali',
      'Mengacak ulang papan',
      'Menutup permainan'
    ],
    answer: 1,
    correctExplanation: 'Benar. Acak ulang menyusun ulang ubin agar tetap ada langkah aman.',
    wrongExplanation: 'Belum tepat. Bantuan hanya menunjukkan pasangan; bila papan buntu, gunakan Acak Ulang.'
  }
]

const COMMON_MISTAKES: readonly { wrong: string; right: string }[] = [
  { wrong: 'Memasangkan ubin yang hanya mirip', right: 'Bandingkan gambar dan angka sampai benar-benar sama' },
  { wrong: 'Memakai bantuan terlalu cepat', right: 'Simpan bantuan untuk kondisi benar-benar buntu' },
  { wrong: 'Memaksa mengambil ubin terkunci', right: 'Buka dulu ubin yang menutup atau menghalanginya' },
  { wrong: 'Mengejar combo tanpa melihat papan', right: 'Perhatikan pasangan berikutnya yang akan terbuka' }
]

function createMiniState(stacked = false): SolitaireState {
  return createSolitaireState({
    levelId: 'tutorial-demo',
    mode: 'practice',
    layoutId: 'custom',
    layout: stacked ? DEMO_LAYOUT_STACKED : DEMO_LAYOUT_FLAT,
    seed: 'tutorial',
    maxHints: 3,
    maxShuffles: 2
  })
}

function pickFreeTile(state: SolitaireState): SolitaireState {
  const freeTiles = state.tiles.filter((tile) => isFreeTile(tile, state.tiles))
  const target = freeTiles.find((tile) => tile.uid !== state.selected) ?? freeTiles[0]
  if (!target) return { ...state, message: 'Tidak ada ubin bebas yang bisa dipilih.' }
  return selectTile(state, target.uid)
}

function matchFirstAvailable(state: SolitaireState): SolitaireState {
  const pairs = getAvailablePairsForState(state)
  if (pairs.length === 0) return { ...state, message: 'Belum ada pasangan bebas yang bisa dicocokkan.' }

  const selected = state.tiles.find((tile) => tile.uid === state.selected && !tile.removed)
  if (selected) {
    const partner = state.tiles.find(
      (tile) =>
        tile.uid !== selected.uid &&
        !tile.removed &&
        tile.typeId === selected.typeId &&
        isFreeTile(tile, state.tiles)
    )
    if (partner) return tryMatch(state, selected.uid, partner.uid)
  }

  const pair = pairs[0]!
  return tryMatch(state, pair.first, pair.second)
}

function requestHint(state: SolitaireState, tier: StrategyHint['tier']): SolitaireState {
  return useHint(state, tier).state
}

function DemoBoard({ state, onTileClick, caption }: DemoBoardProps) {
  const freeCount = state.tiles.filter((tile) => isFreeTile(tile, state.tiles)).length
  const pairCount = getAvailablePairsForState(state).length

  return (
    <div>
      {caption ? <p className="text-sm leading-relaxed text-slate-300">{caption}</p> : null}
      <div className="mt-4 grid grid-cols-4 justify-items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/70 p-3 sm:gap-4 sm:p-5">
        {state.tiles.map((tile) => {
          const definition = getTileDefinition(tile.typeId)
          const free = isFreeTile(tile, state.tiles)
          const selected = state.selected === tile.uid
          const hinted = state.hintPair?.includes(tile.uid) ?? false
          const reason = lockReason(tile, state.tiles)
          const appearance = tile.removed
            ? 'pointer-events-none scale-90 border-white/5 bg-white/5 opacity-20'
            : selected
              ? 'scale-105 border-teal-300 bg-teal-400/20 shadow-[0_0_22px_rgba(45,212,191,0.35)]'
              : hinted
                ? 'animate-pulse border-amber-300 bg-amber-400/15'
                : free
                  ? 'border-white/20 bg-gradient-to-b from-slate-700 to-slate-800 hover:-translate-y-1 hover:border-teal-300'
                  : 'border-white/5 bg-slate-800/60 opacity-70'

          return (
            <button
              key={tile.uid}
              type="button"
              disabled={tile.removed || state.status !== 'playing'}
              onClick={() => onTileClick(tile.uid)}
              title={`${definition.label} — ${tile.removed ? 'diambil' : free ? 'bebas' : reason || 'terkunci'}`}
              className={`relative flex h-20 w-14 flex-col items-center justify-center rounded-xl border text-center transition-all duration-300 sm:h-24 sm:w-16 ${appearance}`}
            >
              <span className="absolute right-1 top-1 text-[9px] text-slate-300">L{tile.z + 1}</span>
              <span className="text-2xl sm:text-3xl">{GROUP_GLYPHS[definition.group]}</span>
              <span className="mt-1 text-[10px] font-bold tracking-wide text-white">{definition.code}</span>
              <span className="text-[9px] text-slate-300">
                {tile.removed ? 'Diambil' : free ? 'Bebas' : 'Terkunci'}
              </span>
            </button>
          )
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-300">
        <span className="rounded-full border border-teal-400/20 bg-teal-400/10 px-3 py-1">Bebas: {freeCount}</span>
        <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1">
          Pasangan siap: {pairCount}
        </span>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">
          Diambil: {state.matchedPairs}
        </span>
      </div>
      <p
        aria-live="polite"
        className="mt-3 min-h-12 rounded-xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-teal-100"
      >
        {state.message}
      </p>
    </div>
  )
}

function ActionBar({
  state,
  onPick,
  onMatch,
  onHint,
  onShuffle,
  onReset,
  hintLabel = 'Bantuan'
}: ActionBarProps) {
  const playing = state.status === 'playing'
  const baseButton =
    'min-h-12 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-semibold text-slate-100 transition-all duration-300 hover:border-teal-300/60 hover:bg-teal-400/10 disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
      <button type="button" disabled={!playing} onClick={onPick} className={baseButton}>
        Pilih
      </button>
      <button type="button" disabled={!playing} onClick={onMatch} className={baseButton}>
        Cocokkan
      </button>
      <button
        type="button"
        disabled={!playing || state.hintsUsed >= state.maxHints}
        onClick={onHint}
        className={baseButton}
        title={`Sisa bantuan ${state.maxHints - state.hintsUsed}`}
      >
        {hintLabel} · {state.maxHints - state.hintsUsed}
      </button>
      <button
        type="button"
        disabled={!playing || state.shufflesUsed >= state.maxShuffles}
        onClick={onShuffle}
        className={baseButton}
        title={`Sisa acak ulang ${state.maxShuffles - state.shufflesUsed}`}
      >
        Acak Ulang · {state.maxShuffles - state.shufflesUsed}
      </button>
      <button
        type="button"
        onClick={onReset}
        className={`${baseButton} col-span-2 sm:col-span-1`}
      >
        Ulangi Demo
      </button>
    </div>
  )
}

export default function Tutorial({ onStartPractice, onBack }: TutorialProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const [completed, setCompleted] = useState<Set<number>>(() => new Set<number>())
  const [showQuiz, setShowQuiz] = useState(false)
  const [demoState, setDemoState] = useState<SolitaireState>(() => createMiniState(false))
  const [practiceState, setPracticeState] = useState<SolitaireState | null>(null)
  const [quizIndex, setQuizIndex] = useState(0)
  const [quizChoice, setQuizChoice] = useState<number | null>(null)
  const [quizScore, setQuizScore] = useState(0)

  const step = TUTORIAL_STEPS[currentStep]!
  const isLastStep = currentStep === TUTORIAL_STEPS.length - 1
  const finished = completed.size === TUTORIAL_STEPS.length

  const groupSamples = useMemo(
    () =>
      (Object.keys(GROUP_LABELS) as TileGroup[]).map((group) => ({
        group,
        label: GROUP_LABELS[group],
        definition: TILE_DEFINITIONS.find((definition) => definition.group === group)
      })),
    []
  )

  useEffect(() => {
    setDemoState(createMiniState(currentStep === 4))
    setShowQuiz(false)
  }, [currentStep])

  const goBack = () => {
    if (onBack) {
      onBack()
      return
    }
    window.location.hash = '#/home'
  }

  const startPractice = () => {
    if (onStartPractice) {
      onStartPractice()
      return
    }
    window.location.hash = '#/game?mode=practice'
  }

  const markCompleted = (index: number) => {
    setCompleted((previous) => (previous.has(index) ? previous : new Set(previous).add(index)))
  }

  const handleNext = () => {
    markCompleted(currentStep)
    if (!isLastStep) setCurrentStep(currentStep + 1)
  }

  const handlePrevious = () => {
    setCurrentStep((value) => Math.max(0, value - 1))
  }

  const openQuiz = () => {
    setQuizIndex(0)
    setQuizChoice(null)
    setQuizScore(0)
    setShowQuiz(true)
  }

  const chooseQuizAnswer = (index: number) => {
    if (quizChoice !== null) return
    setQuizChoice(index)
    if (index === QUIZ_QUESTIONS[quizIndex]!.answer) setQuizScore((value) => value + 1)
  }

  const nextQuizQuestion = () => {
    if (quizIndex < QUIZ_QUESTIONS.length - 1) {
      setQuizIndex(quizIndex + 1)
      setQuizChoice(null)
      return
    }
    setQuizIndex(QUIZ_QUESTIONS.length)
  }

  const demoClickTile = (uid: string) => {
    setDemoState((previous) => selectTile(previous, uid))
  }

  const practiceClickTile = (uid: string) => {
    setPracticeState((previous) => (previous ? selectTile(previous, uid) : previous))
  }

  const resetDemo = () => setDemoState(createMiniState(currentStep === 4))
  const resetPractice = () => setPracticeState(createMiniState(false))

  const renderVisual = (material: TutorialStep) => {
    switch (material.visual) {
      case 'intro':
        return (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-white">Papan mini</h2>
              <span className="rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-xs font-semibold text-teal-200">
                Contoh
              </span>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {['🎋', '🔵', '🀄', '🌸'].map((glyph, index) => (
                <div
                  key={glyph}
                  className={`flex h-20 items-center justify-center rounded-2xl border border-white/10 bg-slate-800/70 text-3xl transition-all duration-300 sm:h-24 ${
                    index % 2 === 0 ? 'animate-pulse border-teal-300/40' : ''
                  }`}
                >
                  {glyph}
                </div>
              ))}
            </div>
            <p className="mt-6 text-sm leading-relaxed text-slate-300">
              Temukan dua ubin yang gambarnya sama persis. Di langkah berikutnya kamu akan mencoba sendiri.
            </p>
          </div>
        )

      case 'tiles':
        return (
          <div>
            <h2 className="text-xl font-bold text-white">Contoh ubin</h2>
            <p className="mt-2 text-sm text-slate-300">Tujuh kelompok, satu aturan yang sama.</p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {groupSamples.map(({ group, label, definition }) =>
                definition ? (
                  <div
                    key={group}
                    className="rounded-2xl border border-white/10 bg-slate-900/70 p-3 transition-all duration-300 hover:border-teal-300/50"
                  >
                    <span className="text-2xl">{GROUP_GLYPHS[group]}</span>
                    <p className="mt-1 text-sm font-bold text-white">{label}</p>
                    <p className="text-[11px] text-slate-400">
                      {definition.label} · {definition.code}
                    </p>
                  </div>
                ) : null
              )}
            </div>
            <p className="mt-4 text-xs leading-relaxed text-slate-400">
              Nama kelompok membantu mengenali ubin, tetapi yang menentukan pasangan adalah simbol dan angkanya.
            </p>
          </div>
        )

      case 'select':
      case 'match':
      case 'free':
      case 'hint':
      case 'shuffle':
      case 'strategy': {
        const smart = material.visual === 'strategy'
        return (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold text-white">Coba langsung</h2>
              <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-200">
                {VISUAL_LABELS[material.visual]}
              </span>
            </div>
            <div className="mt-2">
              <DemoBoard
                state={demoState}
                onTileClick={demoClickTile}
                caption={DEMO_CAPTIONS[material.visual]}
              />
            </div>
            <ActionBar
              state={demoState}
              onPick={() => setDemoState(pickFreeTile)}
              onMatch={() => setDemoState(matchFirstAvailable)}
              onHint={() => setDemoState((previous) => requestHint(previous, smart ? 'smart' : 'basic'))}
              onShuffle={() => setDemoState(useShuffle)}
              onReset={resetDemo}
              hintLabel={smart ? 'Saran Pintar' : 'Bantuan'}
            />
            {smart ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {(['basic', 'smart', 'expert'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setDemoState((previous) => requestHint(previous, tier))}
                    className="min-h-11 rounded-xl border border-amber-300/20 bg-amber-300/10 px-4 py-2 text-xs font-semibold text-amber-100 transition-all duration-300 hover:border-amber-300/60"
                  >
                    Saran {TIER_LABELS[tier]}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        )
      }

      case 'score':
        return (
          <div>
            <h2 className="text-xl font-bold text-white">Perhitungan skor</h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
                <p className="text-xs text-slate-400">Pasangan pertama</p>
                <p className="mt-1 text-2xl font-black text-teal-300">+{CONTOK_SKOR_PERTAMA}</p>
              </div>
              <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4">
                <p className="text-xs text-emerald-200/80">Combo ×2 dalam 1 detik</p>
                <p className="mt-1 text-2xl font-black text-emerald-300">+{CONTOK_SKOR_COMBO}</p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              Angka di atas hanya contoh pada kesulitan Pemula. Skor asli bergantung combo, kecepatan, dan level.
            </p>
            <div className="mt-5">
              <DemoBoard
                state={demoState}
                onTileClick={demoClickTile}
                caption="Ambil pasangan di papan mini untuk melihat skor bertambah."
              />
              <ActionBar
                state={demoState}
                onPick={() => setDemoState(pickFreeTile)}
                onMatch={() => setDemoState(matchFirstAvailable)}
                onHint={() => setDemoState((previous) => requestHint(previous, 'basic'))}
                onShuffle={() => setDemoState(useShuffle)}
                onReset={resetDemo}
              />
            </div>
          </div>
        )

      case 'mistakes':
        return (
          <div>
            <h2 className="text-xl font-bold text-white">Kesalahan umum</h2>
            <div className="mt-4 space-y-3">
              {COMMON_MISTAKES.map((item) => (
                <div key={item.wrong} className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
                  <p className="text-sm text-rose-300">✕ {item.wrong}</p>
                  <p className="mt-1 text-sm text-emerald-300">✓ {item.right}</p>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={openQuiz}
              className="mt-4 min-h-12 w-full rounded-xl border border-teal-300/40 bg-teal-400/15 px-4 py-3 text-sm font-bold text-teal-100 transition-all duration-300 hover:bg-teal-400/25"
            >
              Uji pemahaman dengan kuis mini
            </button>
          </div>
        )

      default:
        return null
    }
  }

  const quizQuestion = QUIZ_QUESTIONS[quizIndex]

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950 text-slate-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.16),transparent_45%),radial-gradient(circle_at_bottom_right,rgba(16,185,129,0.12),transparent_45%)]" />

      <div className="relative mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={goBack}
            className="min-h-11 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-200 transition-all duration-300 hover:border-teal-300/50"
          >
            ← Kembali
          </button>
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-teal-300">Cara Bermain</p>
            <p className="text-sm text-slate-400">Belajar sambil mencoba</p>
          </div>
          <button
            type="button"
            onClick={startPractice}
            className="min-h-11 rounded-xl border border-emerald-300/30 bg-emerald-400/10 px-4 py-2 text-sm font-semibold text-emerald-100 transition-all duration-300 hover:bg-emerald-400/20"
          >
            Latihan mandiri →
          </button>
        </header>

        <section className="mt-6 rounded-3xl border border-white/10 bg-slate-950/80 p-4 backdrop-blur sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-semibold text-white">
              Langkah {currentStep + 1} dari {TUTORIAL_STEPS.length}
            </span>
            <span className="text-slate-400">{completed.size} materi selesai</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${((currentStep + 1) / TUTORIAL_STEPS.length) * 100}%` }}
            />
          </div>
          <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-10">
            {TUTORIAL_STEPS.map((material, index) => {
              const done = completed.has(index)
              const active = index === currentStep
              return (
                <button
                  key={material.id}
                  type="button"
                  title={material.title}
                  aria-label={`Langkah ${index + 1}: ${material.title}`}
                  aria-current={active ? 'step' : undefined}
                  onClick={() => setCurrentStep(index)}
                  className={`min-h-11 rounded-xl border text-sm font-bold transition-all duration-300 ${
                    active
                      ? 'border-teal-300 bg-teal-400/20 text-teal-100'
                      : done
                        ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
                        : 'border-white/10 bg-white/5 text-slate-400 hover:border-white/30'
                  }`}
                >
                  {done ? '✓' : index + 1}
                </button>
              )
            })}
          </div>
        </section>

        <main className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <section className="rounded-3xl border border-white/10 bg-slate-950/80 p-5 backdrop-blur sm:p-7">
            <span className="inline-flex rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-xs font-bold text-teal-200">
              {VISUAL_LABELS[step.visual]}
            </span>
            <h1 className="mt-4 text-2xl font-black leading-tight text-white sm:text-3xl">{step.title}</h1>
            <p className="mt-2 text-sm font-semibold text-teal-200">{step.subtitle}</p>
            <div className="mt-5 space-y-3">
              {step.explanation.map((paragraph, index) => (
                <p key={index} className="text-sm leading-relaxed text-slate-300 sm:text-base">
                  {paragraph}
                </p>
              ))}
            </div>
            <div className="mt-6 rounded-2xl border border-amber-300/20 bg-amber-300/5 p-4">
              <p className="text-sm font-semibold text-amber-100">💡 Tips: {step.tip}</p>
            </div>
            <button
              type="button"
              onClick={openQuiz}
              className="mt-4 min-h-11 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-200 transition-all duration-300 hover:border-teal-300/50"
            >
              Buka kuis mini kapan saja
            </button>
          </section>

          <section className="rounded-3xl border border-white/10 bg-slate-950/80 p-5 backdrop-blur sm:p-7">
            {renderVisual(step)}
          </section>
        </main>

        <section className="mt-6 rounded-3xl border border-white/10 bg-slate-950/80 p-5 backdrop-blur sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">Ringkasan materi</h2>
              <p className="text-sm text-slate-400">{completed.size} dari {TUTORIAL_STEPS.length} materi selesai</p>
            </div>
            <button
              type="button"
              onClick={startPractice}
              className="min-h-12 rounded-xl border border-emerald-300/40 bg-emerald-400/15 px-5 py-3 text-sm font-bold text-emerald-100 transition-all duration-300 hover:bg-emerald-400/25"
            >
              Buka latihan mandiri →
            </button>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {TUTORIAL_STEPS.map((material, index) => {
              const done = completed.has(index)
              return (
                <button
                  key={material.id}
                  type="button"
                  onClick={() => setCurrentStep(index)}
                  className={`flex min-h-12 items-center gap-3 rounded-xl border px-3 py-2 text-left text-sm transition-all duration-300 ${
                    done
                      ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-100'
                      : 'border-white/10 bg-white/5 text-slate-400 hover:border-white/25'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                      done ? 'bg-emerald-400/20 text-emerald-200' : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {done ? '✓' : index + 1}
                  </span>
                  <span className="font-semibold">{material.title}</span>
                </button>
              )
            })}
          </div>

          {finished ? (
            <div className="mt-4 rounded-2xl border border-teal-300/30 bg-teal-400/10 p-4 text-sm text-teal-100">
              Selamat! Semua materi selesai. Buka latihan mandiri atau uji kemampuanmu dengan kuis mini.
            </div>
          ) : null}

          {practiceState ? (
            <div className="mt-5 rounded-2xl border border-teal-300/20 bg-slate-900/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-white">Latihan mini</h3>
                <button
                  type="button"
                  onClick={() => setPracticeState(null)}
                  className="min-h-11 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200"
                >
                  Tutup latihan
                </button>
              </div>
              <div className="mt-2">
                <DemoBoard
                  state={practiceState}
                  onTileClick={practiceClickTile}
                  caption="Selesaikan dua pasangan tanpa bantuan. Ini langkah yang sama seperti di permainan utama."
                />
              </div>
              <ActionBar
                state={practiceState}
                onPick={() => setPracticeState((previous) => (previous ? pickFreeTile(previous) : previous))}
                onMatch={() => setPracticeState((previous) => (previous ? matchFirstAvailable(previous) : previous))}
                onHint={() => setPracticeState((previous) => (previous ? requestHint(previous, 'basic') : previous))}
                onShuffle={() => setPracticeState((previous) => (previous ? useShuffle(previous) : previous))}
                onReset={resetPractice}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setPracticeState(createMiniState(false))}
              className="mt-4 min-h-12 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-slate-200 transition-all duration-300 hover:border-teal-300/50"
            >
              Coba latihan mini di sini
            </button>
          )}
        </section>

        <footer className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={handlePrevious}
            disabled={currentStep === 0}
            className="min-h-12 rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-200 transition-all duration-300 hover:border-teal-300/50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            ← Sebelumnya
          </button>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={goBack}
              className="min-h-12 rounded-xl border border-white/10 bg-slate-900/70 px-5 py-3 text-sm font-semibold text-slate-300 transition-all duration-300 hover:border-white/30"
            >
              Lewati Tutorial
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="min-h-12 rounded-xl border border-teal-300/40 bg-gradient-to-r from-teal-500 to-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-teal-500/20 transition-all duration-300 hover:brightness-110"
            >
              {isLastStep ? 'Selesaikan Tutorial' : 'Lanjut →'}
            </button>
          </div>
        </footer>
      </div>

      {showQuiz ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Tutup kuis"
            onClick={() => setShowQuiz(false)}
            className="absolute inset-0 bg-slate-950/85 backdrop-blur"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Kuis mini cara bermain"
            className="relative z-10 w-full max-w-lg rounded-3xl border border-white/10 bg-slate-900/95 p-5 shadow-2xl sm:p-7"
          >
            {quizQuestion ? (
              <>
                <p className="text-xs font-bold uppercase tracking-widest text-teal-300">
                  Soal {quizIndex + 1} dari {QUIZ_QUESTIONS.length}
                </p>
                <h2 className="mt-3 text-xl font-bold text-white">{quizQuestion.question}</h2>
                <div className="mt-4 space-y-2">
                  {quizQuestion.options.map((option, index) => {
                    const correct = index === quizQuestion.answer
                    const chosen = quizChoice === index
                    const answerStyle =
                      quizChoice === null
                        ? 'border-white/10 bg-white/5 hover:border-teal-300/50'
                        : correct
                          ? 'border-emerald-400 bg-emerald-400/10 text-emerald-100'
                          : chosen
                            ? 'border-rose-400 bg-rose-400/10 text-rose-100'
                            : 'border-white/5 bg-white/5 text-slate-500'
                    return (
                      <button
                        key={option}
                        type="button"
                        disabled={quizChoice !== null}
                        onClick={() => chooseQuizAnswer(index)}
                        className={`min-h-12 w-full rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-all duration-300 ${answerStyle}`}
                      >
                        {String.fromCharCode(65 + index)}. {option}
                      </button>
                    )
                  })}
                </div>
                {quizChoice !== null ? (
                  <p className="mt-4 rounded-xl border border-white/10 bg-slate-950/70 p-3 text-sm text-teal-100">
                    {quizChoice === quizQuestion.answer
                      ? quizQuestion.correctExplanation
                      : quizQuestion.wrongExplanation}
                  </p>
                ) : null}
                <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setShowQuiz(false)}
                    className="min-h-12 rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-200"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    disabled={quizChoice === null}
                    onClick={nextQuizQuestion}
                    className="min-h-12 rounded-xl border border-teal-300/40 bg-teal-400/20 px-5 py-3 text-sm font-bold text-teal-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {quizIndex === QUIZ_QUESTIONS.length - 1 ? 'Lihat hasil' : 'Soal berikutnya'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Kuis selesai</p>
                <h2 className="mt-3 text-2xl font-black text-white">Hasil: {quizScore} dari {QUIZ_QUESTIONS.length}</h2>
                <p className="mt-2 text-sm text-slate-300">
                  {quizScore === QUIZ_QUESTIONS.length
                    ? 'Luar biasa! Kamu sudah paham aturan utamanya.'
                    : 'Baca lagi materi yang masih ragu, lalu coba kuis ulang.'}
                </p>
                <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setShowQuiz(false)}
                    className="min-h-12 rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-200"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    onClick={openQuiz}
                    className="min-h-12 rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-200"
                  >
                    Ulangi kuis
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      markCompleted(currentStep)
                      setShowQuiz(false)
                      startPractice()
                    }}
                    className="min-h-12 rounded-xl border border-emerald-300/40 bg-emerald-400/20 px-5 py-3 text-sm font-bold text-emerald-100"
                  >
                    Mulai latihan
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
