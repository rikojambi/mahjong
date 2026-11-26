import type { TileDefinition, TileGroup } from '../types'

const suitValues = ['satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan']

function makeSuit(group: 'bamboo' | 'dots' | 'characters', prefix: string, name: string): TileDefinition[] {
  return Array.from({ length: 9 }, (_, index) => {
    const value = index + 1
    return {
      id: `${group}-${value}`,
      group,
      value,
      label: `${name} ${suitValues[index]}`,
      code: `${prefix}${value}`
    }
  })
}

const winds: TileDefinition[] = [
  { id: 'wind-east', group: 'winds', value: 1, label: 'Angin Timur', code: 'ET' },
  { id: 'wind-south', group: 'winds', value: 2, label: 'Angin Selatan', code: 'ES' },
  { id: 'wind-west', group: 'winds', value: 3, label: 'Angin Barat', code: 'EB' },
  { id: 'wind-north', group: 'winds', value: 4, label: 'Angin Utara', code: 'EU' }
]

const dragons: TileDefinition[] = [
  { id: 'dragon-red', group: 'dragons', value: 1, label: 'Naga Merah', code: 'NM' },
  { id: 'dragon-green', group: 'dragons', value: 2, label: 'Naga Hijau', code: 'NH' },
  { id: 'dragon-white', group: 'dragons', value: 3, label: 'Naga Putih', code: 'NP' }
]

const flowers: TileDefinition[] = [
  { id: 'flower-plum', group: 'flowers', value: 1, label: 'Bunga Plum', code: 'BP' },
  { id: 'flower-orchid', group: 'flowers', value: 2, label: 'Bunga Anggrek', code: 'BA' },
  { id: 'flower-chrysanthemum', group: 'flowers', value: 3, label: 'Bunga Krisan', code: 'BK' },
  { id: 'flower-rose', group: 'flowers', value: 4, label: 'Bunga Mawar', code: 'BM' }
]

const seasons: TileDefinition[] = [
  { id: 'season-spring', group: 'seasons', value: 1, label: 'Musim Semi', code: 'MS' },
  { id: 'season-summer', group: 'seasons', value: 2, label: 'Musim Panas', code: 'MP' },
  { id: 'season-autumn', group: 'seasons', value: 3, label: 'Musim Gugur', code: 'MG' },
  { id: 'season-winter', group: 'seasons', value: 4, label: 'Musim Dingin', code: 'MD' }
]

export const TILE_DEFINITIONS: readonly TileDefinition[] = [
  ...makeSuit('bamboo', 'B', 'Bambu'),
  ...makeSuit('dots', 'D', 'Lingkaran'),
  ...makeSuit('characters', 'C', 'Karakter'),
  ...winds,
  ...dragons,
  ...flowers,
  ...seasons
]

export const TILE_BY_ID = new Map<string, TileDefinition>(TILE_DEFINITIONS.map((tile) => [tile.id, tile]))

export const GROUP_LABELS: Record<TileGroup, string> = {
  bamboo: 'Bambu',
  dots: 'Lingkaran',
  characters: 'Karakter',
  winds: 'Angin',
  dragons: 'Naga',
  flowers: 'Bunga',
  seasons: 'Musim'
}

export function getTileDefinition(typeId: string): TileDefinition {
  const definition = TILE_BY_ID.get(typeId)
  if (!definition) throw new Error(`Jenis ubin tidak dikenal: ${typeId}`)
  return definition
}

/**
 * Kumpulan pasangan identik yang tersedia untuk pembangkit papan.
 * 34 jenis utama × 4 salinan = 68 pasangan, 8 jenis bonus × 2 salinan = 8 pasangan.
 * Total 76 pasangan (152 ubin) cukup untuk layout terbesar 144 ubin.
 * Bunga dan musim sengaja dibuat berpasangan identik agar aturan
 * "cocokkan dua ubin identik" berlaku konsisten di seluruh permainan.
 */
export function buildStandardPairs(): string[][] {
  const pairs: string[][] = []
  for (const definition of TILE_DEFINITIONS) {
    const copies = definition.group === 'flowers' || definition.group === 'seasons' ? 1 : 2
    for (let i = 0; i < copies; i += 1) {
      pairs.push([definition.id, definition.id])
    }
  }
  return pairs
}
