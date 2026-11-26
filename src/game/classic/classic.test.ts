import { describe, expect, it } from 'vitest'
import type { Tile } from '../types'
import {
  aiTakeTurn,
  chooseAiClaim,
  chooseAiDiscard,
  claimTile,
  CLASSIC_TILE_TYPES,
  createClassicGame,
  discardTile,
  drawTile,
  getClaims,
  getWinningTiles,
  isWinningHand,
  makeClassicTile,
  normalizeRules,
  passClaims,
  scoreWinningHand
} from './index'
import type { ClaimOption, ClassicState, Meld } from './index'

function hand(prefix: string, typeIds: string[]): Tile[] {
  return typeIds.map((typeId, index) => makeClassicTile(`${prefix}-${index}-${typeId}`, typeId))
}

interface TestSetup {
  hands?: Tile[][]
  melds?: Meld[][]
  wall?: Tile[]
  discards?: Tile[]
  currentPlayer?: number
  phase?: ClassicState['phase']
  lastDiscard?: Tile | null
  lastDiscardPlayer?: number | null
  seed?: string | number
}

function testState(setup: TestSetup = {}): ClassicState {
  const names = ['Anda', 'AI 1', 'AI 2', 'AI 3']
  return {
    players: names.map((name, id) => ({
      id,
      name,
      isAI: id !== 0,
      hand: setup.hands?.[id] ?? [],
      melds: setup.melds?.[id] ?? [],
      score: 0,
      isDealer: id === 0,
      selfDraw: false
    })),
    wall: setup.wall ?? [makeClassicTile('cadangan', 'dots-9')],
    discards: setup.discards ?? [],
    currentPlayer: setup.currentPlayer ?? 0,
    phase: setup.phase ?? 'drawing',
    lastDiscard: setup.lastDiscard ?? null,
    lastDiscardPlayer: setup.lastDiscardPlayer ?? null,
    message: '',
    config: normalizeRules(),
    turnCount: 0,
    seed: setup.seed ?? 'uji',
    winner: null
  }
}

const WINNING_TILES = [
  'bamboo-1', 'bamboo-2', 'bamboo-3', 'bamboo-4', 'bamboo-5',
  'bamboo-6', 'bamboo-7', 'bamboo-8', 'bamboo-9',
  'dots-1', 'dots-2', 'dots-3', 'wind-east', 'wind-east'
]

describe('dek dan pembagian awal', () => {
  it('membuat 136 ubin dari 34 jenis tanpa bunga/musim dan membagi 13 per pemain', () => {
    const state = createClassicGame('klasik-1')
    const all = [...state.players.flatMap((player) => player.hand), ...state.wall]

    expect(CLASSIC_TILE_TYPES).toHaveLength(34)
    expect(all).toHaveLength(136)
    expect(new Set(all.map((tile) => tile.uid)).size).toBe(136)

    const counts = new Map<string, number>()
    for (const tile of all) counts.set(tile.typeId, (counts.get(tile.typeId) ?? 0) + 1)
    expect(counts.size).toBe(34)
    expect([...counts.values()].every((count) => count === 4)).toBe(true)
    expect(all.some((tile) => tile.typeId.startsWith('flower') || tile.typeId.startsWith('season'))).toBe(false)

    expect(state.players.map((player) => player.hand.length)).toEqual([13, 13, 13, 13])
    expect(state.wall).toHaveLength(84)
    expect(state.players[0]!.isDealer).toBe(true)
    expect(state.players.filter((player) => player.isAI)).toHaveLength(3)
    expect(state.phase).toBe('drawing')
  })

  it('menghasilkan tangan yang sama untuk seed sama dan berbeda untuk seed lain', () => {
    const uids = (seed: string): string[] => createClassicGame(seed).players.map((player) => player.hand.map((tile) => tile.uid).join(','))
    expect(uids('ulang')).toEqual(uids('ulang'))
    expect(uids('ulang')).not.toEqual(uids('berbeda'))
  })
})

describe('alur giliran', () => {
  it('draw mengurangi dinding dan memberi satu ubin ke pemain saat ini', () => {
    const state = testState({
      hands: [hand('tangan', ['bamboo-1']), [], [], []],
      wall: [makeClassicTile('tarik', 'dots-1'), makeClassicTile('sisa', 'dots-2')]
    })
    const next = drawTile(state)

    expect(state.wall).toHaveLength(2)
    expect(next.wall.map((tile) => tile.uid)).toEqual(['sisa'])
    expect(next.players[0]!.hand).toHaveLength(2)
    expect(next.players[0]!.hand.some((tile) => tile.uid === 'tarik')).toBe(true)
    expect(next.players[0]!.selfDraw).toBe(true)
    expect(next.phase).toBe('discarding')
  })

  it('discard memasukkan ubin ke tumpukan buangan dan mengganti giliran', () => {
    const state = testState({
      hands: [hand('tangan', ['bamboo-1', 'bamboo-2']), [], [], []],
      phase: 'discarding'
    })
    const uid = state.players[0]!.hand[0]!.uid
    const next = discardTile(state, 0, uid)

    expect(next.players[0]!.hand).toHaveLength(1)
    expect(next.discards).toHaveLength(1)
    expect(next.discards[0]!.uid).toBe(uid)
    expect(next.lastDiscard?.uid).toBe(uid)
    expect(next.lastDiscardPlayer).toBe(0)
    expect(next.currentPlayer).toBe(1)
    expect(next.phase).toBe('claiming')
  })

  it('menolak buangan dari pemain yang bukan giliran dengan pesan bahasa Indonesia', () => {
    const state = testState({ hands: [hand('tangan', ['bamboo-1']), [], [], []], phase: 'discarding' })
    const next = discardTile(state, 2, state.players[0]!.hand[0]!.uid)

    expect(next.message).toMatch(/bukan giliran/i)
    expect(next.discards).toHaveLength(0)
    expect(state.players[0]!.hand).toHaveLength(1)
  })

  it('mengakhiri permainan bila dinding habis', () => {
    const kosong = drawTile(testState({ phase: 'drawing', wall: [] }))
    expect(kosong.phase).toBe('finished')
    expect(kosong.message).toMatch(/habis/i)

    const lewat = passClaims(testState({ phase: 'claiming', wall: [] }))
    expect(lewat.phase).toBe('finished')
    expect(lewat.winner).toBeNull()
  })
})

describe('klaim', () => {
  function stateClaimDragon(typeId: string, ownTiles: string[], claimerId: number): ClassicState {
    const claimed = makeClassicTile('buangan', typeId)
    const hands: Tile[][] = [[], [], [], []]
    hands[claimerId] = hand(`p${claimerId}`, ownTiles)
    return testState({
      hands,
      discards: [claimed],
      lastDiscard: claimed,
      lastDiscardPlayer: 0,
      currentPlayer: 1,
      phase: 'claiming'
    })
  }

  it('chow hanya tersedia untuk pemain berikutnya dan harus tiga ubin berurutan', () => {
    const claimed = makeClassicTile('buangan', 'bamboo-3')
    const state = testState({
      hands: [[], hand('p1', ['bamboo-1', 'bamboo-2', 'dots-8']), hand('p2', ['bamboo-1', 'bamboo-2', 'dots-8']), hand('p3', ['bamboo-1', 'bamboo-2', 'dots-8'])],
      discards: [claimed],
      lastDiscard: claimed,
      lastDiscardPlayer: 0,
      currentPlayer: 1,
      phase: 'claiming'
    })

    const chows = getClaims(state, 1).filter((option) => option.kind === 'chow')
    expect(chows.length).toBeGreaterThan(0)
    const usedTypes = chows[0]!.tileUids.map((uid) => state.players[1]!.hand.find((tile) => tile.uid === uid)!.typeId)
    expect(usedTypes.sort()).toEqual(['bamboo-1', 'bamboo-2'])
    expect(getClaims(state, 2).some((option) => option.kind === 'chow')).toBe(false)
    expect(getClaims(state, 3).some((option) => option.kind === 'chow')).toBe(false)

    const after = claimTile(state, 1, chows[0]!)
    expect(after.players[1]!.melds).toHaveLength(1)
    expect(after.players[1]!.melds[0]!.kind).toBe('chow')
    expect(after.players[1]!.melds[0]!.tiles.map((tile) => tile.typeId).sort()).toEqual(['bamboo-1', 'bamboo-2', 'bamboo-3'])
    expect(after.players[1]!.hand).toHaveLength(1)
    expect(after.currentPlayer).toBe(1)
    expect(after.phase).toBe('discarding')
    expect(after.discards).toHaveLength(0)
  })

  it('pung valid dengan dua ubin identik dan ditolak bila tidak ada', () => {
    const state = stateClaimDragon('dragon-red', ['dragon-red', 'dragon-red', 'dots-2'], 2)
    const pung = getClaims(state, 2).find((option) => option.kind === 'pung')
    expect(pung).toBeDefined()

    const after = claimTile(state, 2, pung!)
    expect(after.players[2]!.melds[0]!.kind).toBe('pung')
    expect(after.players[2]!.melds[0]!.tiles).toHaveLength(3)
    expect(after.players[2]!.hand).toHaveLength(1)
    expect(after.currentPlayer).toBe(2)

    expect(getClaims(state, 1).some((option) => option.kind === 'pung')).toBe(false)
    const invalid: ClaimOption = {
      kind: 'pung',
      playerId: 1,
      tileUid: 'buangan',
      tileUids: [],
      label: 'Pung tidak valid'
    }
    const rejected = claimTile(state, 1, invalid)
    expect(rejected.message).toMatch(/tidak valid/i)
    expect(rejected.players[1]!.melds).toHaveLength(0)
    expect(rejected.discards).toHaveLength(1)
  })

  it('kong valid dengan tiga ubin identik dan ditolak dengan hanya dua', () => {
    const state = stateClaimDragon('dragon-green', ['dragon-green', 'dragon-green', 'dragon-green', 'dots-4'], 3)
    const kong = getClaims(state, 3).find((option) => option.kind === 'kong')
    expect(kong).toBeDefined()

    const after = claimTile(state, 3, kong!)
    expect(after.players[3]!.melds[0]!.kind).toBe('kong')
    expect(after.players[3]!.melds[0]!.tiles).toHaveLength(4)
    expect(after.players[3]!.hand).toHaveLength(1)
    expect(after.phase).toBe('discarding')

    const kurang = stateClaimDragon('dragon-green', ['dragon-green', 'dragon-green'], 1)
    expect(getClaims(kurang, 1).some((option) => option.kind === 'kong')).toBe(false)
  })
})

describe('kemenangan dan penilaian', () => {
  it('mendeteksi mahjong 4 set + pasangan, termasuk bila sudah punya set', () => {
    expect(isWinningHand(hand('lengkap', WINNING_TILES), [])).toBe(true)
    expect(isWinningHand(hand('kurang', WINNING_TILES.slice(0, 13)), [])).toBe(false)

    const waiting = WINNING_TILES.slice(0, 13)
    expect(getWinningTiles(hand('tunggu', waiting), [])).toContain('wind-east')

    const melds: Meld[] = [{ kind: 'pung', tiles: hand('set', ['dragon-red', 'dragon-red', 'dragon-red']), fromPlayer: null }]
    const denganSet = hand('setuju', [
      'dots-1', 'dots-2', 'dots-3', 'bamboo-1', 'bamboo-2', 'bamboo-3',
      'dots-4', 'dots-5', 'dots-6', 'wind-east', 'wind-east'
    ])
    expect(isWinningHand(denganSet, melds)).toBe(true)
  })

  it('klaim mahjong mengakhiri permainan dan menambah poin pemenang', () => {
    const claimed = makeClassicTile('menang', 'wind-east')
    const state = testState({
      hands: [[], hand('tunggu', WINNING_TILES.slice(0, 13)), [], []],
      discards: [claimed],
      lastDiscard: claimed,
      lastDiscardPlayer: 0,
      currentPlayer: 1,
      phase: 'claiming'
    })

    const option = getClaims(state, 1).find((candidate) => candidate.kind === 'mahjong')
    expect(option).toBeDefined()
    const after = claimTile(state, 1, option!)
    expect(after.phase).toBe('finished')
    expect(after.winner).toBe(1)
    expect(after.players[1]!.score).toBeGreaterThan(0)
    expect(after.message).toMatch(/menang/i)
  })

  it('skor dapat dikonfigurasi dan memberi bonus draw sendiri', () => {
    const state = testState()
    const melds: Meld[] = [
      { kind: 'chow', tiles: hand('c', ['bamboo-1', 'bamboo-2', 'bamboo-3']), fromPlayer: null },
      { kind: 'pung', tiles: hand('p', ['dragon-red', 'dragon-red', 'dragon-red']), fromPlayer: null },
      { kind: 'kong', tiles: hand('k', ['wind-east', 'wind-east', 'wind-east', 'wind-east']), fromPlayer: null }
    ]
    const player = { ...state.players[0]!, melds, hand: hand('pasangan', ['dots-1', 'dots-1']), selfDraw: true }
    const rules = normalizeRules()
    const skor = scoreWinningHand(player, {})

    expect(skor).toBeGreaterThan(rules.baseScore)
    expect(scoreWinningHand({ ...player, selfDraw: false }, {})).toBe(skor - rules.selfDrawBonus)
    expect(scoreWinningHand(player, { dragonBonus: 99 })).toBeGreaterThan(skor)
    expect(scoreWinningHand(player, { kongScore: 99 })).toBeGreaterThan(skor)
    expect(scoreWinningHand(player, { baseScore: 1 })).toBeLessThan(skor)
  })
})

describe('AI', () => {
  it('memilih ubin yang paling sedikit membentuk pasangan/urutan', () => {
    const state = testState({
      phase: 'discarding',
      currentPlayer: 1,
      hands: [[], hand('p1', ['bamboo-1', 'bamboo-2', 'bamboo-3', 'dots-5', 'dots-6', 'wind-north', 'dragon-white']), [], []]
    })
    const uid = chooseAiDiscard(state, 1)!
    const typeId = state.players[1]!.hand.find((tile) => tile.uid === uid)!.typeId

    expect(['wind-north', 'dragon-white']).toContain(typeId)
  })

  it('mengambil klaim yang meningkatkan kekuatan tangan', () => {
    const state = stateClaimAi()
    expect(chooseAiClaim(state, 1)?.kind).toBe('pung')

    const after = aiTakeTurn(state)
    expect(after.players[1]!.melds).toHaveLength(1)
    expect(after.phase).toBe('claiming')
  })

  it('satu giliran AI deterministik dan tidak menggerakkan pemain manusia', () => {
    const state = testState({
      phase: 'drawing',
      currentPlayer: 1,
      hands: [[], hand('p1', ['bamboo-1', 'dots-2', 'wind-east']), [], []],
      wall: [makeClassicTile('tarik1', 'dots-3'), makeClassicTile('tarik2', 'bamboo-5')]
    })

    const first = aiTakeTurn(state)
    const second = aiTakeTurn(state)
    expect(first).toEqual(second)
    expect(first.players[0]!.hand).toEqual(state.players[0]!.hand)
    expect(first.phase).toBe('claiming')
    expect(first.discards).toHaveLength(1)

    const manusia = testState({ phase: 'drawing', currentPlayer: 0 })
    const unchanged = aiTakeTurn(manusia)
    expect(unchanged.message).toMatch(/manusia/i)
    expect(unchanged.phase).toBe('drawing')
  })

  it('simulasi 40 langkah berjalan tanpa crash dan dapat diulang', () => {
    function simulate(): ClassicState {
      const awal = createClassicGame('simulasi-klasik')
      let state: ClassicState = { ...awal, players: awal.players.map((player) => ({ ...player, isAI: true })) }
      for (let langkah = 0; langkah < 40 && state.phase !== 'finished'; langkah += 1) {
        state = aiTakeTurn(state)
        expect(state.players).toHaveLength(4)
        expect(state.players.every((player) => player.hand.length >= 0)).toBe(true)
        expect(state.turnCount).toBeGreaterThanOrEqual(langkah)
      }
      return state
    }

    const hasil = simulate()
    expect(hasil.discards.length).toBeGreaterThan(0)
    expect(hasil).toEqual(simulate())
  })
})

function stateClaimAi(): ClassicState {
  const claimed = makeClassicTile('buangan-ai', 'dragon-red')
  return testState({
    hands: [[], hand('ai', ['dragon-red', 'dragon-red', 'dots-1']), [], []],
    discards: [claimed],
    lastDiscard: claimed,
    lastDiscardPlayer: 0,
    currentPlayer: 1,
    phase: 'claiming',
    seed: 'ai-tetap'
  })
}
