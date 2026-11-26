/**
 * AI heuristik lokal (tanpa Math.random).
 *
 * - Ubin dibuang berdasarkan sisa potensi pasangan/urutan: semakin sedikit
 *   potensi yang hilang, semakin cocok ubin itu dibuang. Ubin angin/naga
 *   tunggal mendapat penalti kecil karena sulit dipakai.
 * - Klaim diambil bila menaikkan kekuatan tangan sesuai ukuran heuristik.
 * - Semua hasil imbang dipecah dengan hash dari `state.seed` dan `turnCount`,
 *   sehingga simulasi tetap deterministik dan dapat diulang.
 */
import { hashSeed } from '../engine/random'
import { TILE_DEFINITIONS } from '../engine/tiles'
import type { Tile } from '../types'
import { claimTile, discardTile, drawTile, getClaims, passClaims } from './engine'
import type { ClaimOption, ClassicState, Meld } from './types'

const SUITS = new Set(['bamboo', 'dots', 'characters'])
const GROUP_BY_ID = new Map(TILE_DEFINITIONS.map((definition) => [definition.id, definition.group]))

function jitter(state: ClassicState, key: string): number {
  return (hashSeed(`${state.seed}:${state.turnCount}:${key}`) % 1000) / 1_000_000
}

/** Skor potensi pasangan, triplet, dan urutan dari sekumpulan ubin. */
export function tilePotential(tiles: readonly Tile[]): number {
  const counts = new Map<string, number>()
  for (const tile of tiles) {
    counts.set(tile.typeId, (counts.get(tile.typeId) ?? 0) + 1)
  }

  let score = 0
  for (const count of counts.values()) {
    if (count >= 3) score += 3
    else if (count >= 2) score += 1
  }

  for (const [typeId, count] of counts) {
    const group = GROUP_BY_ID.get(typeId)
    if (!group || !SUITS.has(group)) continue
    const value = Number(typeId.slice(typeId.lastIndexOf('-') + 1))
    if (value <= 7) {
      const after = counts.get(`${group}-${value + 1}`) ?? 0
      const later = counts.get(`${group}-${value + 2}`) ?? 0
      if (after > 0 && later > 0) score += 2 * Math.min(count, after, later)
    }
    if (value <= 8 && (counts.get(`${group}-${value + 1}`) ?? 0) > 0) score += 0.5
    if (value >= 2 && (counts.get(`${group}-${value - 1}`) ?? 0) > 0) score += 0.5
  }
  return score
}

/** Kekuatan tangan: set jadi lebih bernilai daripada ubin lepas. */
export function handStrength(hand: readonly Tile[], melds: readonly Meld[]): number {
  let strength = tilePotential(hand) + melds.length * 3
  for (const meld of melds) {
    if (meld.kind === 'kong') strength += 1
    const honor = meld.tiles.some((tile) => {
      const group = GROUP_BY_ID.get(tile.typeId)
      return group === 'winds' || group === 'dragons'
    })
    if (honor) strength += 0.5
  }
  return strength
}

/** Memilih uid ubin yang paling sedikit merusak potensi tangan. */
export function chooseAiDiscard(state: ClassicState, playerId: number): string | null {
  const player = state.players[playerId]
  if (!player || player.hand.length === 0) return null

  let bestUid: string | null = null
  let bestScore = Number.NEGATIVE_INFINITY
  for (const tile of player.hand) {
    const rest = player.hand.filter((item) => item.uid !== tile.uid)
    const group = GROUP_BY_ID.get(tile.typeId)
    const sameType = player.hand.filter((item) => item.typeId === tile.typeId).length
    const loneHonor = (group === 'winds' || group === 'dragons') && sameType === 1 ? 0.25 : 0
    // Potensi sisa yang lebih tinggi berarti ubin ini paling sedikit dibutuhkan.
    const score = tilePotential(rest) + loneHonor + jitter(state, `buang-${tile.uid}`)

    if (score > bestScore || (score === bestScore && bestUid !== null && tile.uid < bestUid)) {
      bestScore = score
      bestUid = tile.uid
    }
  }
  return bestUid
}

/** Keuntungan heuristic dari sebuah klaim (mahjong selalu bernilai tertinggi). */
function claimGain(state: ClassicState, playerId: number, option: ClaimOption): number {
  if (option.kind === 'mahjong') return 1000

  const player = state.players[playerId]!
  const before = handStrength(player.hand, player.melds)
  const used = new Set(option.tileUids)
  const rest = player.hand.filter((tile) => !used.has(tile.uid))
  const usedTiles = player.hand.filter((tile) => used.has(tile.uid))
  const claimed = state.discards.find((tile) => tile.uid === option.tileUid)
  const meld: Meld = {
    kind: option.kind,
    tiles: claimed ? [...usedTiles, claimed] : usedTiles,
    fromPlayer: state.lastDiscardPlayer
  }
  const after = handStrength(rest, [...player.melds, meld])
  return after - before + (option.kind === 'kong' ? 0.5 : 0)
    + jitter(state, `klaim-${option.kind}-${option.tileUid}`)
}

/** Memilih klaim terbaik untuk pemain ini, atau null bila tidak menguntungkan. */
export function chooseAiClaim(state: ClassicState, playerId: number): ClaimOption | null {
  const options = getClaims(state, playerId)
  if (options.length === 0) return null

  const winning = options.find((option) => option.kind === 'mahjong')
  if (winning) return winning

  let best: ClaimOption | null = null
  let bestGain = 1.5
  for (const option of options) {
    const gain = claimGain(state, playerId, option)
    if (gain >= bestGain) {
      bestGain = gain
      best = option
    }
  }
  return best
}

function drawAndDiscard(state: ClassicState): ClassicState {
  const drawn = drawTile(state)
  if (drawn.phase !== 'discarding') return drawn
  const uid = chooseAiDiscard(drawn, drawn.currentPlayer)
  if (!uid) return drawn
  return discardTile(drawn, drawn.currentPlayer, uid)
}

/**
 * Menjalankan satu langkah AI: klaim (bila ada) lalu buang, atau ambil lalu
 * buang. Pemain manusia tidak pernah digerakkan oleh fungsi ini.
 */
export function aiTakeTurn(state: ClassicState): ClassicState {
  if (state.phase === 'finished') return { ...state, message: 'Permainan sudah selesai.' }

  if (state.phase === 'claiming') {
    let best: { playerId: number; option: ClaimOption; gain: number } | null = null
    for (const player of state.players) {
      if (!player.isAI) continue
      const option = chooseAiClaim(state, player.id)
      if (!option) continue
      const gain = claimGain(state, player.id, option)
      if (!best || gain > best.gain) best = { playerId: player.id, option, gain }
    }

    if (best) {
      const claimed = claimTile(state, best.playerId, best.option)
      if (claimed.phase !== 'discarding') return claimed
      if (!claimed.players[best.playerId]!.isAI) return claimed
      const uid = chooseAiDiscard(claimed, best.playerId)
      return uid ? discardTile(claimed, best.playerId, uid) : claimed
    }

    const passed = passClaims(state)
    if (passed.phase !== 'drawing') return passed
    if (!passed.players[passed.currentPlayer]!.isAI) return passed
    return drawAndDiscard(passed)
  }

  const player = state.players[state.currentPlayer]!
  if (!player.isAI) return { ...state, message: 'Menunggu giliran pemain manusia.' }

  if (state.phase === 'drawing') return drawAndDiscard(state)

  const uid = chooseAiDiscard(state, player.id)
  if (!uid) return { ...state, message: 'Tidak ada ubin yang bisa dibuang.' }
  return discardTile(state, player.id, uid)
}
