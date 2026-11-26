/** Tipe data inti yang dipakai bersama oleh engine dan UI. */

export type TileGroup =
  | 'bamboo'
  | 'dots'
  | 'characters'
  | 'winds'
  | 'dragons'
  | 'flowers'
  | 'seasons'

export interface TileDefinition {
  id: string
  group: TileGroup
  /** Nomor 1–9 untuk tiga suit, 1–4 untuk angin/bunga/musim, 1–3 untuk naga. */
  value: number
  /** Nama tampilan bahasa Indonesia. */
  label: string
  /** Kode pendek untuk aksesibilitas/tes. */
  code: string
}

/** Posisi dalam satuan setengah ubin. Satu ubin menempati 2x2 satuan. */
export interface Position {
  x: number
  y: number
  z: number
}

export interface Tile extends Position {
  uid: string
  typeId: string
  removed: boolean
}

export interface Layout {
  id: string
  name: string
  description: string
  positions: Position[]
}

export type GameMode = 'adventure' | 'quick' | 'daily' | 'practice' | 'multiplayer'

export type Difficulty = 'pemula' | 'mudah' | 'menengah' | 'sulit' | 'ahli'

export interface LevelConfig {
  id: string
  number: number
  name: string
  difficulty: Difficulty
  layoutId: string
  seed: number | string
  /** Batas waktu dalam milidetik; null berarti tanpa batas waktu. */
  timeLimitMs: number | null
  /** Target langkah; null berarti tidak ada target. */
  moveTarget: number | null
  bonus: boolean
  xpReward: number
  /** Jumlah bantuan dan pengacakan yang diizinkan. */
  maxHints: number
  maxShuffles: number
}

export interface AvailablePair {
  first: string
  second: string
  typeId: string
}

export interface StrategyHint {
  first: string
  second: string
  typeId: string
  reason: string
  /** Skor heuristik 0–100, bukan jaminan langkah optimal. */
  confidence: number
  tier: 'basic' | 'smart' | 'expert'
}

export interface SolitaireSnapshot {
  tiles: Tile[]
  selected: string | null
  moves: number
  matchedPairs: number
  score: number
  combo: number
  maxCombo: number
  hintsUsed: number
  shufflesUsed: number
  status: GameStatus
  solution: Array<[string, string]>
  hintPair: [string, string] | null
  lastMatchAt: number
}

export type GameStatus = 'playing' | 'won' | 'lost'

export interface SolitaireState {
  levelId: string
  mode: GameMode
  layoutId: string
  /** Disimpan hanya untuk layout kustom agar game bisa dipulihkan. */
  customLayout?: Layout
  tiles: Tile[]
  selected: string | null
  moves: number
  matchedPairs: number
  score: number
  combo: number
  maxCombo: number
  hintsUsed: number
  shufflesUsed: number
  maxHints: number
  maxShuffles: number
  status: GameStatus
  /** true bila tidak ada pasangan tersedia namun masih ada sisa pengacakan. */
  blocked: boolean
  history: SolitaireSnapshot[]
  solution: Array<[string, string]>
  hintPair: [string, string] | null
  seed: number
  seedLabel: string
  levelNumber: number
  difficulty: Difficulty
  timeLimitMs: number | null
  moveTarget: number | null
  startedAt: number
  elapsedMs: number
  lastMatchAt: number
  message: string
}

export interface SavedGame {
  version: 1
  state: SolitaireState
  savedAt: number
}
