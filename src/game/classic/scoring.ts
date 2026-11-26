/**
 * Penilaian sederhana Mahjong Klasik (bukan yaku regional lengkap).
 *
 * Ringkasan aturan:
 * - Setiap kemenangan mendapat `baseScore` + `winBonus`.
 * - Chow bernilai `chowScore`; pung `pungScore`; kong `kongScore` (lebih tinggi).
 * - Set pung/kong bertema angin atau naga dikali `honorMultiplier`.
 * - Set yang memuat naga mendapat `dragonBonus`; set angin `windBonus`.
 * - Pasangan naga/angin di tangan juga memberi bonus yang sama.
 * - Kemenangan dengan draw sendiri mendapat `selfDrawBonus`.
 */
import { TILE_DEFINITIONS } from '../engine/tiles'
import type { ClassicPlayer, ClassicRules } from './types'

export const DEFAULT_CLASSIC_RULES: ClassicRules = {
  baseScore: 20,
  winBonus: 10,
  chowScore: 1,
  pungScore: 4,
  kongScore: 8,
  honorMultiplier: 2,
  dragonBonus: 6,
  windBonus: 4,
  selfDrawBonus: 5,
  humanPlayerIds: [0]
}

/** Menggabungkan aturan buatan pemain dengan nilai bawaan. */
export function normalizeRules(config: Partial<ClassicRules> = {}): ClassicRules {
  return {
    ...DEFAULT_CLASSIC_RULES,
    ...config,
    humanPlayerIds: config.humanPlayerIds ? [...config.humanPlayerIds] : [...DEFAULT_CLASSIC_RULES.humanPlayerIds]
  }
}

function groupOf(typeId: string): string | undefined {
  return TILE_DEFINITIONS.find((definition) => definition.id === typeId)?.group
}

/** Menghitung poin tangan pemenang berdasarkan set dan tangan yang tersisa. */
export function scoreWinningHand(player: ClassicPlayer, config: Partial<ClassicRules> = {}): number {
  const rules = normalizeRules(config)
  let score = rules.baseScore + rules.winBonus

  for (const meld of player.melds) {
    const groups = meld.tiles.map((tile) => groupOf(tile.typeId))
    const honor = groups.some((group) => group === 'winds' || group === 'dragons')

    if (meld.kind === 'chow') {
      score += rules.chowScore
    } else {
      const setScore = meld.kind === 'kong' ? rules.kongScore : rules.pungScore
      score += setScore * (honor ? rules.honorMultiplier : 1)
    }
    if (groups.includes('dragons')) score += rules.dragonBonus
    if (groups.includes('winds')) score += rules.windBonus
  }

  const counts = new Map<string, number>()
  for (const tile of player.hand) {
    counts.set(tile.typeId, (counts.get(tile.typeId) ?? 0) + 1)
  }
  for (const [typeId, count] of counts) {
    if (count < 2) continue
    const group = groupOf(typeId)
    if (group === 'dragons') score += rules.dragonBonus
    if (group === 'winds') score += rules.windBonus
  }

  if (player.selfDraw) score += rules.selfDrawBonus
  return score
}
