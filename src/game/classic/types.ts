/** Tipe data untuk mesin Mahjong Klasik empat pemain (satu manusia + tiga AI). */
import type { Tile } from '../types'

/** Tiga jenis set lengkap. Kong memakai empat ubin tetapi tetap dihitung satu set. */
export type MeldKind = 'chow' | 'pung' | 'kong'
export type ClaimKind = MeldKind | 'mahjong'

export interface Meld {
  kind: MeldKind
  tiles: Tile[]
  /** Pemain yang membuang ubin yang diambil; null bila tidak berasal dari buangan. */
  fromPlayer: number | null
}

export interface ClaimOption {
  kind: ClaimKind
  playerId: number
  /** Ubin dari tumpukan buangan yang diambil pemain. */
  tileUid: string
  /** Ubin tangan yang dipakai: dua untuk chow/pung, tiga untuk kong. */
  tileUids: string[]
  label: string
}

export interface ClassicPlayer {
  id: number
  name: string
  isAI: boolean
  hand: Tile[]
  melds: Meld[]
  score: number
  isDealer: boolean
  /** true bila ubin terakhir didapat dengan mengambil dari dinding (bonus skor). */
  selfDraw: boolean
}

/**
 * Aturan sederhana yang dapat diatur. Skor dihitung dari nilai dasar,
 * jenis set, bonus naga/angin, kemenangan, dan bonus draw sendiri.
 */
export interface ClassicRules {
  baseScore: number
  winBonus: number
  chowScore: number
  pungScore: number
  kongScore: number
  honorMultiplier: number
  dragonBonus: number
  windBonus: number
  selfDrawBonus: number
  /** Id pemain manusia; sisanya menjadi AI. Default: [0]. */
  humanPlayerIds: number[]
}

export type ClassicPhase = 'drawing' | 'discarding' | 'claiming' | 'finished'

export interface ClassicState {
  players: ClassicPlayer[]
  wall: Tile[]
  discards: Tile[]
  currentPlayer: number
  phase: ClassicPhase
  lastDiscard: Tile | null
  lastDiscardPlayer: number | null
  message: string
  config: ClassicRules
  /** Jumlah aksi (ambil, buang, klaim, lewat) yang sudah terjadi. */
  turnCount: number
  seed: string | number
  winner: number | null
}
