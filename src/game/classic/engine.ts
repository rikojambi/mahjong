/**
 * Mesin Mahjong Klasik empat pemain.
 *
 * Aturan yang dipakai:
 * - Dek 136 ubin = 34 jenis × 4 salinan (bunga/musim tidak dipakai).
 * - Setiap pemain mulai dengan 13 ubin; dealer (pemain 0) bergerak lebih dulu.
 * - Giliran: ambil satu ubin dari dinding, lalu buang satu ubin.
 * - Setelah membuang, pemain lain boleh mengklaim: chow hanya untuk pemain
 *   berikutnya dan harus tiga ubin berurutan satu suit; pung tiga identik;
 *   kong empat identik. Kemenangan (mahjong) bisa diklaim siapa saja.
 * - Setelah klaim berhasil, giliran berpindah ke pemain yang mengklaim dan ia
 *   wajib membuang ubin (mahjong langsung mengakhiri permainan).
 * - Mahjong = 4 set + 1 pasangan. Kong tidak mengambil ubin pengganti.
 * - Semua fungsi murni: state lama tidak pernah diubah.
 */
import { createRng, shuffleArray } from '../engine/random'
import { getTileDefinition, TILE_DEFINITIONS } from '../engine/tiles'
import type { Tile } from '../types'
import { normalizeRules, scoreWinningHand } from './scoring'
import type { ClaimOption, ClassicPlayer, ClassicRules, ClassicState, Meld } from './types'

/** 27 suit (3×9) + 4 angin + 3 naga = 34 jenis. */
export const CLASSIC_TILE_TYPES: readonly string[] = TILE_DEFINITIONS
  .filter((definition) => definition.group !== 'flowers' && definition.group !== 'seasons')
  .map((definition) => definition.id)

const TYPE_ORDER = new Map(CLASSIC_TILE_TYPES.map((typeId, index) => [typeId, index]))

/** Ubin ditempatkan di origin; posisi hanya dipakai UI, bukan logika mesin. */
export function makeClassicTile(uid: string, typeId: string): Tile {
  return { uid, typeId, x: 0, y: 0, z: 0, removed: false }
}

function sortHand(hand: Tile[]): void {
  hand.sort((a, b) => {
    const left = TYPE_ORDER.get(a.typeId) ?? Number.MAX_SAFE_INTEGER
    const right = TYPE_ORDER.get(b.typeId) ?? Number.MAX_SAFE_INTEGER
    return left - right || a.uid.localeCompare(b.uid)
  })
}

function cloneTile(tile: Tile): Tile {
  return { ...tile }
}

function cloneMeld(meld: Meld): Meld {
  return { kind: meld.kind, fromPlayer: meld.fromPlayer, tiles: meld.tiles.map(cloneTile) }
}

function cloneState(state: ClassicState): ClassicState {
  return {
    ...state,
    players: state.players.map((player) => ({
      ...player,
      hand: player.hand.map(cloneTile),
      melds: player.melds.map(cloneMeld)
    })),
    wall: state.wall.map(cloneTile),
    discards: state.discards.map(cloneTile),
    lastDiscard: state.lastDiscard ? cloneTile(state.lastDiscard) : null,
    config: normalizeRules({ ...state.config })
  }
}

function withMessage(state: ClassicState, message: string): ClassicState {
  return { ...state, message }
}

function countsFromTiles(tiles: readonly Tile[]): number[] {
  const counts = Array<number>(CLASSIC_TILE_TYPES.length).fill(0)
  for (const tile of tiles) {
    const index = TYPE_ORDER.get(tile.typeId)
    if (index !== undefined) counts[index]! += 1
  }
  return counts
}

/** Mencoba memecah sisa tangan menjadi `setsNeeded` set (triplet/urutan). */
function canFormSets(counts: number[], setsNeeded: number): boolean {
  if (setsNeeded === 0) return counts.every((count) => count === 0)

  const first = counts.findIndex((count) => count > 0)
  if (first < 0) return false
  const typeId = CLASSIC_TILE_TYPES[first]!
  const definition = getTileDefinition(typeId)

  if (counts[first]! >= 3) {
    counts[first]! -= 3
    const ok = canFormSets(counts, setsNeeded - 1)
    counts[first]! += 3
    if (ok) return true
  }

  if (definition.group === 'bamboo' || definition.group === 'dots' || definition.group === 'characters') {
    const second = TYPE_ORDER.get(`${definition.group}-${definition.value + 1}`)
    const third = TYPE_ORDER.get(`${definition.group}-${definition.value + 2}`)
    if (second !== undefined && third !== undefined && definition.value <= 7) {
      if (counts[second]! > 0 && counts[third]! > 0) {
        counts[first]! -= 1
        counts[second]! -= 1
        counts[third]! -= 1
        const ok = canFormSets(counts, setsNeeded - 1)
        counts[first]! += 1
        counts[second]! += 1
        counts[third]! += 1
        if (ok) return true
      }
    }
  }
  return false
}

/** Benar bila 14 ubin (termasuk set) dapat disusun menjadi 4 set + pasangan. */
export function isWinningHand(tiles: readonly Tile[], melds: readonly Meld[]): boolean {
  if (melds.length > 4) return false
  const setsNeeded = 4 - melds.length
  if (tiles.length !== setsNeeded * 3 + 2) return false

  const counts = countsFromTiles(tiles)
  for (let index = 0; index < CLASSIC_TILE_TYPES.length; index += 1) {
    if (counts[index]! < 2) continue
    counts[index]! -= 2
    const ok = canFormSets(counts, setsNeeded)
    counts[index]! += 2
    if (ok) return true
  }
  return false
}

/** Jenis ubin yang melengkapi kemenangan (uid buatan, cocok untuk uji/UI). */
export function getWinningTiles(hand: readonly Tile[], melds: readonly Meld[]): string[] {
  const counts = countsFromTiles(hand)
  const inMelds = countsFromTiles(melds.flatMap((meld) => meld.tiles))
  const results: string[] = []

  for (const typeId of CLASSIC_TILE_TYPES) {
    const index = TYPE_ORDER.get(typeId)!
    if ((counts[index] ?? 0) + (inMelds[index] ?? 0) >= 4) continue
    if (isWinningHand([...hand, makeClassicTile(`menang-${typeId}`, typeId)], melds)) {
      results.push(typeId)
    }
  }
  return results
}

/** Membuat state awal dengan pengacakan deterministik dari seed. */
export function createClassicGame(seed: string | number, config: Partial<ClassicRules> = {}): ClassicState {
  const rules = normalizeRules(config)
  const rng = createRng(seed)
  const deck: Tile[] = []

  CLASSIC_TILE_TYPES.forEach((typeId, typeIndex) => {
    for (let copy = 0; copy < 4; copy += 1) {
      deck.push(makeClassicTile(`ubin-${typeIndex}-${copy}`, typeId))
    }
  })

  const shuffled = shuffleArray(deck, rng)
  const names = ['Anda', 'AI 1', 'AI 2', 'AI 3']
  const players: ClassicPlayer[] = names.map((name, id) => ({
    id,
    name,
    isAI: !rules.humanPlayerIds.includes(id),
    hand: [],
    melds: [],
    score: 0,
    isDealer: id === 0,
    selfDraw: false
  }))

  for (let round = 0; round < 13; round += 1) {
    for (let id = 0; id < 4; id += 1) {
      players[id]!.hand.push(shuffled[round * 4 + id]!)
    }
  }
  for (const player of players) sortHand(player.hand)

  return {
    players,
    wall: shuffled.slice(52),
    discards: [],
    currentPlayer: 0,
    phase: 'drawing',
    lastDiscard: null,
    lastDiscardPlayer: null,
    message: 'Permainan dimulai. Pemain Anda mendapat giliran pertama.',
    config: rules,
    turnCount: 0,
    seed,
    winner: null
  }
}

function finishWin(state: ClassicState, playerId: number): ClassicState {
  const player = state.players[playerId]!
  const points = scoreWinningHand(player, state.config)
  player.score += points
  state.phase = 'finished'
  state.winner = playerId
  state.message = player.selfDraw
    ? `${player.name} menang Mahjong dengan draw sendiri (+${points} poin).`
    : `${player.name} menang Mahjong dari buangan (+${points} poin).`
  return state
}

/** Pemain saat ini mengambil ubin dari dinding; dinding habis berarti selesai. */
export function drawTile(state: ClassicState): ClassicState {
  if (state.phase === 'finished') return withMessage(state, 'Permainan sudah selesai.')
  if (state.phase !== 'drawing') return withMessage(state, 'Belum saatnya mengambil ubin.')

  if (state.wall.length === 0) {
    return { ...state, phase: 'finished', message: 'Dinding ubin habis, permainan selesai tanpa pemenang.' }
  }

  const next = cloneState(state)
  const player = next.players[next.currentPlayer]!
  const tile = next.wall.shift()!
  player.hand.push(tile)
  sortHand(player.hand)
  player.selfDraw = true
  next.turnCount += 1
  next.message = `${player.name} mengambil ubin ${getTileDefinition(tile.typeId).label}.`

  if (isWinningHand(player.hand, player.melds)) return finishWin(next, player.id)
  next.phase = 'discarding'
  return next
}

/** Pemain saat ini membuang satu ubin dari tangannya. */
export function discardTile(state: ClassicState, playerId: number, tileUid: string): ClassicState {
  if (state.phase === 'finished') return withMessage(state, 'Permainan sudah selesai.')
  if (state.phase !== 'discarding') return withMessage(state, 'Belum giliran membuang ubin.')
  if (playerId !== state.currentPlayer) return withMessage(state, 'Bukan giliran pemain ini untuk membuang ubin.')

  const next = cloneState(state)
  const player = next.players[playerId]!
  const index = player.hand.findIndex((tile) => tile.uid === tileUid)
  if (index < 0) return withMessage(state, 'Ubin tidak ditemukan di tangan pemain.')

  const [tile] = player.hand.splice(index, 1)
  player.selfDraw = false
  next.discards.push(tile!)
  next.lastDiscard = cloneTile(tile!)
  next.lastDiscardPlayer = playerId
  next.currentPlayer = (playerId + 1) % 4
  next.phase = 'claiming'
  next.turnCount += 1
  next.message = `${player.name} membuang ubin ${getTileDefinition(tile!.typeId).label}.`
  return next
}

function sameUids(left: readonly string[], right: readonly string[]): boolean {
  if (left.length !== right.length) return false
  const a = [...left].sort()
  const b = [...right].sort()
  return a.every((uid, index) => uid === b[index])
}

/**
 * Daftar klaim sah untuk seorang pemain atas ubin buangan terakhir.
 * Chow hanya untuk pemain berikutnya; pung/kong/mahjong boleh siapa saja.
 */
export function getClaims(state: ClassicState, playerId: number): ClaimOption[] {
  if (state.phase !== 'claiming' || !state.lastDiscard || state.lastDiscardPlayer === null) return []
  const player = state.players[playerId]
  if (!player) return []

  const claimed = state.discards.find((tile) => tile.uid === state.lastDiscard!.uid)
  if (!claimed) return []

  const claimedDefinition = getTileDefinition(claimed.typeId)
  const byType = new Map<string, Tile[]>()
  for (const tile of player.hand) {
    const group = byType.get(tile.typeId) ?? []
    group.push(tile)
    byType.set(tile.typeId, group)
  }

  const options: ClaimOption[] = []
  const label = claimedDefinition.label

  if (isWinningHand([...player.hand, claimed], player.melds)) {
    options.push({
      kind: 'mahjong',
      playerId,
      tileUid: claimed.uid,
      tileUids: [],
      label: `Mahjong dengan ${label}`
    })
  }

  const own = byType.get(claimed.typeId) ?? []
  if (own.length >= 2) {
    options.push({
      kind: 'pung',
      playerId,
      tileUid: claimed.uid,
      tileUids: own.slice(0, 2).map((tile) => tile.uid),
      label: `Pung ${label}`
    })
  }
  if (own.length >= 3) {
    options.push({
      kind: 'kong',
      playerId,
      tileUid: claimed.uid,
      tileUids: own.slice(0, 3).map((tile) => tile.uid),
      label: `Kong ${label}`
    })
  }

  const nextPlayer = (state.lastDiscardPlayer + 1) % 4
  const isSuit = claimedDefinition.group === 'bamboo'
    || claimedDefinition.group === 'dots'
    || claimedDefinition.group === 'characters'
  if (isSuit && playerId === nextPlayer) {
    for (let start = claimedDefinition.value - 2; start <= claimedDefinition.value; start += 1) {
      const values = [start, start + 1, start + 2]
      if (values[0]! < 1 || values[2]! > 9) continue
      const needed = values.filter((value) => value !== claimedDefinition.value)
      const first = byType.get(`${claimedDefinition.group}-${needed[0]}`)?.[0]
      const second = byType.get(`${claimedDefinition.group}-${needed[1]}`)?.[0]
      if (!first || !second) continue
      options.push({
        kind: 'chow',
        playerId,
        tileUid: claimed.uid,
        tileUids: [first.uid, second.uid],
        label: `Chow ${values.join('-')} ${claimedDefinition.group}`
      })
    }
  }

  return options
}

/** Lewati semua klaim; giliran lanjut ke pemain berikutnya. */
export function passClaims(state: ClassicState): ClassicState {
  if (state.phase !== 'claiming') return withMessage(state, 'Tidak ada klaim yang menunggu.')

  const next = cloneState(state)
  next.turnCount += 1
  const upcoming = next.players[next.currentPlayer]!
  next.message = `Tidak ada klaim; giliran ${upcoming.name} mengambil ubin.`
  if (next.wall.length === 0) {
    next.phase = 'finished'
    next.message = 'Dinding ubin habis, permainan selesai tanpa pemenang.'
    return next
  }
  next.phase = 'drawing'
  return next
}

/** Klaim ubin buangan; klaim tidak valid ditolak tanpa mengubah state. */
export function claimTile(state: ClassicState, playerId: number, option: ClaimOption): ClassicState {
  const valid = getClaims(state, playerId).find(
    (candidate) => candidate.kind === option.kind
      && candidate.tileUid === option.tileUid
      && sameUids(candidate.tileUids, option.tileUids ?? [])
  )
  if (!valid) return withMessage(state, 'Klaim tidak valid.')

  const next = cloneState(state)
  const player = next.players[playerId]!
  const claimed = next.discards.find((tile) => tile.uid === valid.tileUid)!
  const used = new Set(valid.tileUids)
  const usedTiles = player.hand.filter((tile) => used.has(tile.uid))
  player.hand = player.hand.filter((tile) => !used.has(tile.uid))
  sortHand(player.hand)

  if (valid.kind === 'mahjong') {
    player.selfDraw = false
    player.hand.push(claimed)
    sortHand(player.hand)
    return finishWin(next, playerId)
  }

  const meld: Meld = {
    kind: valid.kind,
    tiles: [...usedTiles.map(cloneTile), cloneTile(claimed)],
    fromPlayer: next.lastDiscardPlayer
  }
  player.melds.push(meld)
  player.selfDraw = false
  next.discards = next.discards.filter((tile) => tile.uid !== claimed.uid)
  next.lastDiscard = null
  next.lastDiscardPlayer = null
  next.currentPlayer = playerId
  next.phase = 'discarding'
  next.turnCount += 1
  next.message = `${player.name} mengklaim ${valid.label} dan harus membuang ubin.`
  return next
}
