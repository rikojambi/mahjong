import { hashSeed } from '../engine/random'
import { isFreeTile, lockReason } from '../engine/geometry'
import { generateSolvableBoard, reshuffleBoard } from './generator'
import { getLayout } from './layouts'
import { getAvailablePairs, hasAvailablePair } from './pairs'
import { findStrategyHint } from './strategy'
import { matchPoints, winBonus } from '../scoring/score'
import type {
  AvailablePair,
  Difficulty,
  GameMode,
  Layout,
  SavedGame,
  SolitaireSnapshot,
  SolitaireState,
  StrategyHint,
  Tile
} from '../types'

export interface CreateGameOptions {
  levelId?: string
  mode?: GameMode
  layoutId: string
  /** Layout kustom mengirimkan objek ini langsung. */
  layout?: Layout
  seed: string | number
  levelNumber?: number
  difficulty?: Difficulty
  timeLimitMs?: number | null
  moveTarget?: number | null
  maxHints?: number
  maxShuffles?: number
  startedAt?: number
}

const COMBO_WINDOW_MS = 5000

function makeSnapshot(state: SolitaireState): SolitaireSnapshot {
  return {
    tiles: state.tiles.map((tile) => ({ ...tile })),
    selected: state.selected,
    moves: state.moves,
    matchedPairs: state.matchedPairs,
    score: state.score,
    combo: state.combo,
    maxCombo: state.maxCombo,
    hintsUsed: state.hintsUsed,
    shufflesUsed: state.shufflesUsed,
    status: state.status,
    solution: state.solution.map((pair) => [...pair] as [string, string]),
    hintPair: state.hintPair ? [...state.hintPair] as [string, string] : null,
    lastMatchAt: state.lastMatchAt
  }
}

export function createSolitaireState(options: CreateGameOptions): SolitaireState {
  const layout = options.layout ?? getLayout(options.layoutId)
  const board = generateSolvableBoard(layout, options.seed)
  const startedAt = options.startedAt ?? Date.now()
  return {
    levelId: options.levelId ?? 'custom',
    mode: options.mode ?? 'practice',
    layoutId: layout.id,
    customLayout: options.layout ?? undefined,
    tiles: board.tiles,
    selected: null,
    moves: 0,
    matchedPairs: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    hintsUsed: 0,
    shufflesUsed: 0,
    maxHints: options.maxHints ?? 3,
    maxShuffles: options.maxShuffles ?? 2,
    status: 'playing',
    blocked: false,
    history: [],
    solution: board.solution,
    hintPair: null,
    seed: hashSeed(options.seed),
    seedLabel: String(options.seed),
    levelNumber: options.levelNumber ?? 1,
    difficulty: options.difficulty ?? 'pemula',
    timeLimitMs: options.timeLimitMs ?? null,
    moveTarget: options.moveTarget ?? null,
    startedAt,
    elapsedMs: 0,
    lastMatchAt: startedAt,
    message: 'Pilih dua ubin identik yang bebas.'
  }
}

export function getTileById(state: SolitaireState, uid: string): Tile | undefined {
  return state.tiles.find((tile) => tile.uid === uid)
}

export function getRemainingPairCount(state: SolitaireState): number {
  return state.tiles.filter((tile) => !tile.removed).length / 2
}

/** Klik ubin: memilih, membatalkan pilihan, berpindah pilihan, atau mencocokkan. */
export function selectTile(state: SolitaireState, uid: string, now = Date.now()): SolitaireState {
  if (state.status !== 'playing') return { ...state, message: 'Permainan sudah berakhir.' }
  const tile = getTileById(state, uid)
  if (!tile || tile.removed) return { ...state, message: 'Ubin ini sudah diambil.' }
  if (!isFreeTile(tile, state.tiles)) {
    return { ...state, message: lockReason(tile, state.tiles) || 'Ubin ini masih terkunci.' }
  }
  if (state.selected === uid) {
    return { ...state, selected: null, hintPair: null, message: 'Pilihan dibatalkan.' }
  }
  if (state.selected === null) {
    return { ...state, selected: uid, hintPair: null, message: 'Ubin dipilih. Cari pasangan identiknya.' }
  }
  const selected = getTileById(state, state.selected)
  if (!selected) return { ...state, selected: uid, hintPair: null }
  if (selected.typeId === tile.typeId) return tryMatch(state, selected.uid, tile.uid, now)
  return { ...state, selected: uid, hintPair: null, message: 'Jenis berbeda. Pilihan berpindah ke ubin ini.' }
}

/** Mencocokkan dua ubin. Mengembalikan state baru; gagal hanya mengubah pesan. */
export function tryMatch(state: SolitaireState, firstUid: string, secondUid: string, now = Date.now()): SolitaireState {
  if (state.status !== 'playing') return { ...state, message: 'Permainan sudah berakhir.' }
  if (firstUid === secondUid) return { ...state, message: 'Pilih dua ubin yang berbeda.' }
  const first = getTileById(state, firstUid)
  const second = getTileById(state, secondUid)
  if (!first || !second || first.removed || second.removed) {
    return { ...state, message: 'Salah satu ubin sudah diambil.' }
  }
  if (first.typeId !== second.typeId) return { ...state, message: 'Kedua ubin harus identik.' }
  if (!isFreeTile(first, state.tiles) || !isFreeTile(second, state.tiles)) {
    return { ...state, message: 'Kedua ubin harus bebas sebelum dipasangkan.' }
  }

  const snapshot = makeSnapshot(state)
  const sinceLast = Math.max(0, now - state.lastMatchAt)
  const combo = sinceLast <= COMBO_WINDOW_MS ? state.combo + 1 : 1
  const points = matchPoints(combo, sinceLast, state.difficulty, state.timeLimitMs)
  const tiles = state.tiles.map((tile) =>
    tile.uid === firstUid || tile.uid === secondUid ? { ...tile, removed: true } : tile
  )
  const matchedPairs = state.matchedPairs + 1
  const remaining = tiles.filter((tile) => !tile.removed)
  const won = remaining.length === 0
  const finalScore = state.score + points + (won ? winBonus(state.elapsedMs, state.moves + 1, matchedPairs, state.timeLimitMs, state.difficulty) : 0)
  const blocked = !won && !hasAvailablePair(tiles)
  const lost = blocked && state.shufflesUsed >= state.maxShuffles

  let message = combo >= 2 ? `Combo ×${combo}! +${points} poin.` : `Pasangan cocok! +${points} poin.`
  if (won) message = `Papan selesai! Skor akhir ${finalScore}.`
  else if (lost) message = 'Tidak ada pasangan tersedia dan pengacakan sudah habis.'
  else if (blocked) message = 'Tidak ada pasangan tersedia. Gunakan Acak Ubin untuk melanjutkan.'

  return {
    ...state,
    tiles,
    selected: null,
    hintPair: null,
    moves: state.moves + 1,
    matchedPairs,
    score: finalScore,
    combo,
    maxCombo: Math.max(state.maxCombo, combo),
    status: won ? 'won' : lost ? 'lost' : 'playing',
    blocked,
    history: [...state.history.slice(-99), snapshot],
    lastMatchAt: now,
    message
  }
}

/** Undo mengembalikan seluruh kondisi papan, termasuk skor, combo, dan solusi. */
export function undoMove(state: SolitaireState): SolitaireState {
  if (state.status !== 'playing') return { ...state, message: 'Permainan sudah berakhir; langkah tidak dapat dibatalkan.' }
  if (state.history.length === 0) return { ...state, message: 'Belum ada langkah untuk dibatalkan.' }
  const previous = state.history[state.history.length - 1]!
  return {
    ...state,
    ...previous,
    // Bantuan yang sudah dipakai tidak dikembalikan oleh undo; pengacakan
    // tetap bisa dibatalkan seperti langkah biasa.
    hintsUsed: Math.max(state.hintsUsed, previous.hintsUsed),
    shufflesUsed: previous.shufflesUsed,
    tiles: previous.tiles.map((tile) => ({ ...tile })),
    solution: previous.solution.map((pair) => [...pair] as [string, string]),
    hintPair: previous.hintPair ? [...previous.hintPair] as [string, string] : null,
    history: state.history.slice(0, -1),
    blocked: previous.status === 'playing' && !hasAvailablePair(previous.tiles),
    message: 'Langkah terakhir dibatalkan.'
  }
}

export function useHint(state: SolitaireState, tier: StrategyHint['tier'] = 'basic'): {
  state: SolitaireState
  hint: StrategyHint | null
} {
  if (state.status !== 'playing') return { state: { ...state, message: 'Permainan sudah berakhir.' }, hint: null }
  if (state.hintsUsed >= state.maxHints) {
    return { state: { ...state, message: 'Bantuan sudah habis.' }, hint: null }
  }
  const hint = findStrategyHint(state.tiles, tier)
  if (!hint) {
    return { state: { ...state, message: 'Tidak ada pasangan yang bisa ditunjukkan.' }, hint: null }
  }
  return {
    state: {
      ...state,
      hintsUsed: state.hintsUsed + 1,
      selected: null,
      hintPair: [hint.first, hint.second],
      message: hint.reason
    },
    hint
  }
}

/** Shuffle menjaga pasangan tetap identik dan menghasilkan papan yang solvable. */
export function useShuffle(state: SolitaireState, now = Date.now()): SolitaireState {
  if (state.status !== 'playing') return { ...state, message: 'Permainan sudah berakhir.' }
  if (state.shufflesUsed >= state.maxShuffles) return { ...state, message: 'Kesempatan acak ulang sudah habis.' }
  try {
    const reshuffled = reshuffleBoard(state.tiles, `${state.seed}-${state.shufflesUsed}-${now}`)
    const available = hasAvailablePair(reshuffled.tiles)
    if (!available) return { ...state, message: 'Pengacakan gagal menemukan susunan aman. Coba lagi.' }
    const snapshot = makeSnapshot(state)
    return {
      ...state,
      tiles: reshuffled.tiles,
      solution: reshuffled.solution,
      selected: null,
      hintPair: null,
      shufflesUsed: state.shufflesUsed + 1,
      blocked: false,
      history: [...state.history.slice(-99), snapshot],
      message: 'Ubin berhasil diacak ulang. Papan tetap dapat diselesaikan.'
    }
  } catch (error) {
    return { ...state, message: error instanceof Error ? error.message : 'Pengacakan gagal.' }
  }
}

export function tickTimer(state: SolitaireState, now = Date.now()): SolitaireState {
  if (state.status !== 'playing') return state
  const elapsedMs = Math.max(0, now - state.startedAt)
  if (state.timeLimitMs !== null && elapsedMs >= state.timeLimitMs) {
    return { ...state, elapsedMs: state.timeLimitMs, status: 'lost', message: 'Waktu habis! Coba lagi.' }
  }
  return { ...state, elapsedMs }
}

/**
 * Menghentikan waktu saat jeda. `startedAt` digeser ke saat jeda sehingga
 * waktu yang terpakai tidak bertambah selama papan tidak aktif.
 */
export function pauseTimer(state: SolitaireState, now = Date.now()): SolitaireState {
  if (state.status !== 'playing') return state
  return { ...tickTimer(state, now), startedAt: now }
}

/** Melanjutkan waktu setelah jeda tanpa menghitung durasi jeda. */
export function resumeTimer(state: SolitaireState, now = Date.now()): SolitaireState {
  if (state.status !== 'playing') return state
  return { ...state, startedAt: now - state.elapsedMs }
}

export function restartGame(state: SolitaireState, now = Date.now()): SolitaireState {
  return createSolitaireState({
    levelId: state.levelId,
    mode: state.mode,
    layoutId: state.layoutId,
    layout: state.customLayout,
    seed: state.seedLabel,
    levelNumber: state.levelNumber,
    difficulty: state.difficulty,
    timeLimitMs: state.timeLimitMs,
    moveTarget: state.moveTarget,
    maxHints: state.maxHints,
    maxShuffles: state.maxShuffles,
    startedAt: now
  })
}

export function serializeGame(state: SolitaireState): SavedGame {
  return { version: 1, state: structuredClone(state), savedAt: Date.now() }
}

export function restoreGame(saved: SavedGame): SolitaireState | null {
  if (saved?.version !== 1 || !saved.state || !Array.isArray(saved.state.tiles)) return null
  // Waktu yang tersimpan dipakai ulang, bukan dihitung dari cap waktu lama.
  // Dengan demikian menutup aplikasi berjam-jam tidak menghabiskan waktu level.
  const savedElapsed = Number.isFinite(saved.state.elapsedMs) ? Math.max(0, saved.state.elapsedMs) : 0
  const startedAt = Date.now() - savedElapsed
  const base = createSolitaireState({
    levelId: saved.state.levelId,
    mode: saved.state.mode,
    layoutId: saved.state.layoutId,
    layout: saved.state.customLayout,
    seed: saved.state.seedLabel ?? saved.state.seed,
    startedAt
  })
  const restored: SolitaireState = {
    ...base,
    ...saved.state,
    tiles: saved.state.tiles.map((tile) => ({ ...tile })),
    history: Array.isArray(saved.state.history) ? saved.state.history : [],
    solution: Array.isArray(saved.state.solution) ? saved.state.solution : [],
    hintPair: saved.state.hintPair ?? null,
    status: saved.state.status ?? 'playing',
    startedAt,
    elapsedMs: savedElapsed
  }
  if (restored.timeLimitMs !== null && savedElapsed >= restored.timeLimitMs) {
    return { ...restored, elapsedMs: restored.timeLimitMs, status: 'lost', message: 'Waktu habis! Coba lagi.' }
  }
  return restored
}

export function getAvailablePairsForState(state: SolitaireState): AvailablePair[] {
  return getAvailablePairs(state.tiles)
}
