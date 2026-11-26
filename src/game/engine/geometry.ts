import type { Position, Tile } from '../types'

/**
 * Geometri memakai satuan setengah ubin: sebuah ubin menempati 2x2 satuan.
 * Koordinat x/y bertambah ke kanan/bawah, z bertambah ke atas.
 */

export function overlapsHorizontally(a: Position, b: Position): boolean {
  return Math.abs(a.x - b.x) < 2
}

export function overlapsVertically(a: Position, b: Position): boolean {
  return Math.abs(a.y - b.y) < 2
}

export function isCovered(tile: Position, others: readonly Tile[]): boolean {
  return others.some(
    (other) =>
      !other.removed &&
      other.uid !== ('uid' in tile ? tile.uid : '') &&
      other.z > tile.z &&
      overlapsHorizontally(tile, other) &&
      overlapsVertically(tile, other)
  )
}

export function hasSideBlocker(tile: Position, others: readonly Tile[], side: 'left' | 'right'): boolean {
  const targetX = side === 'left' ? tile.x - 2 : tile.x + 2
  return others.some(
    (other) =>
      !other.removed &&
      other.uid !== ('uid' in tile ? tile.uid : '') &&
      other.z === tile.z &&
      other.x === targetX &&
      overlapsVertically(tile, other)
  )
}

/**
 * Ubin bebas bila tidak tertutup DAN minimal satu sisi (kiri atau kanan)
 * terbuka — sesuai aturan Mahjong Solitaire standar.
 */
export function isFreeTile(tile: Tile, tiles: readonly Tile[]): boolean {
  if (tile.removed) return false
  if (isCovered(tile, tiles)) return false
  return !hasSideBlocker(tile, tiles, 'left') || !hasSideBlocker(tile, tiles, 'right')
}

export function getFreeTiles(tiles: readonly Tile[]): Tile[] {
  return tiles.filter((tile) => !tile.removed && isFreeTile(tile, tiles))
}

export function isLocked(tile: Tile, tiles: readonly Tile[]): boolean {
  return !tile.removed && !isFreeTile(tile, tiles)
}

export function lockReason(tile: Tile, tiles: readonly Tile[]): string {
  if (isCovered(tile, tiles)) return 'Ubin ini masih tertutup ubin di atasnya.'
  if (hasSideBlocker(tile, tiles, 'left') && hasSideBlocker(tile, tiles, 'right')) {
    return 'Sisi kiri dan kanan ubin ini masih terhalang.'
  }
  return ''
}

/** Fungsi pembantu untuk generator: posisi kosong dibaca sebagai ubin sementara. */
export function positionAsTile(position: Position, index: number): Tile {
  return { ...position, uid: `slot-${index}`, typeId: '', removed: false }
}
