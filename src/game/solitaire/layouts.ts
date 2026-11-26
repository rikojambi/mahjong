import type { Layout, Position } from '../types'

function grid(cols: number, rows: number, z: number, startX = 0, startY = 0): Position[] {
  const positions: Position[] = []
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      positions.push({ x: startX + col * 2, y: startY + row * 2, z })
    }
  }
  return positions
}

function centeredGrid(cols: number, rows: number, z: number, baseCols: number, baseRows: number): Position[] {
  const startX = ((baseCols - 1) * 2 - (cols - 1) * 2) / 2
  const startY = ((baseRows - 1) * 2 - (rows - 1) * 2) / 2
  return grid(cols, rows, z, startX, startY)
}

function unique(positions: Position[]): Position[] {
  const seen = new Set<string>()
  return positions.filter((position) => {
    const key = `${position.x}:${position.y}:${position.z}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

const turtle = unique([
  ...grid(12, 7, 0),
  ...centeredGrid(8, 5, 1, 12, 7),
  ...centeredGrid(4, 4, 2, 12, 7),
  ...centeredGrid(2, 2, 3, 12, 7)
])

const dragon = unique([
  ...grid(12, 6, 0),
  ...centeredGrid(8, 6, 1, 12, 6),
  ...centeredGrid(4, 4, 2, 12, 6),
  ...centeredGrid(2, 2, 3, 12, 6),
  ...centeredGrid(2, 2, 4, 12, 6)
])

const pyramid = unique([
  ...grid(10, 10, 0),
  ...centeredGrid(6, 6, 1, 10, 10),
  ...centeredGrid(4, 2, 2, 10, 10)
])

const fortress = unique([
  ...grid(12, 8, 0),
  ...centeredGrid(8, 4, 1, 12, 8),
  ...centeredGrid(4, 4, 2, 12, 8)
])

const butterfly = unique([
  ...grid(5, 6, 0, 0, 0),
  ...grid(2, 6, 0, 10, 0),
  ...grid(5, 6, 0, 14, 0),
  ...grid(4, 4, 1, 1, 1),
  ...grid(2, 4, 1, 11, 1),
  ...grid(4, 4, 1, 15, 1),
  ...grid(2, 3, 2, 3, 2),
  ...grid(1, 2, 2, 12, 2),
  ...grid(2, 3, 2, 17, 2),
  ...grid(2, 2, 3, 3, 3),
  ...grid(1, 2, 3, 12, 3),
  ...grid(2, 2, 3, 17, 3),
  ...grid(2, 2, 4, 11, 2),
  ...grid(2, 2, 5, 11, 2)
])

const spider = unique([
  ...grid(12, 8, 0),
  ...centeredGrid(6, 4, 1, 12, 8),
  ...centeredGrid(4, 3, 2, 12, 8),
  ...centeredGrid(2, 2, 3, 12, 8),
  ...centeredGrid(2, 2, 4, 12, 8),
  ...centeredGrid(2, 2, 5, 12, 8)
])

const fourBridges = unique([
  ...grid(12, 4, 0, 0, 4),
  ...grid(4, 10, 0, 4, 0),
  ...grid(10, 2, 1, 1, 5),
  ...grid(2, 8, 1, 5, 1),
  ...grid(2, 3, 2, 1, 2),
  ...grid(2, 3, 2, 9, 2),
  ...grid(2, 3, 2, 1, 9),
  ...grid(2, 3, 2, 9, 9),
  ...centeredGrid(4, 4, 3, 12, 10)
])

export const LAYOUTS: readonly Layout[] = [
  {
    id: 'turtle',
    name: 'Penyu',
    description: 'Layout klasik berbentuk penyu dengan empat lapisan.',
    positions: turtle
  },
  {
    id: 'dragon',
    name: 'Naga',
    description: 'Susunan memanjang dengan lapisan tinggi di tengah.',
    positions: dragon
  },
  {
    id: 'pyramid',
    name: 'Piramida',
    description: 'Basis lebar yang menyempit ke puncak.',
    positions: pyramid
  },
  {
    id: 'fortress',
    name: 'Benteng',
    description: 'Dinding tebal dengan menara di tengah.',
    positions: fortress
  },
  {
    id: 'butterfly',
    name: 'Kupu-kupu',
    description: 'Dua sayap simetris dengan tubuh di tengah.',
    positions: butterfly
  },
  {
    id: 'spider',
    name: 'Laba-laba',
    description: 'Tubuh berlapis dengan delapan kaki.',
    positions: spider
  },
  {
    id: 'four-bridges',
    name: 'Empat Jembatan',
    description: 'Empat jembatan mengelilingi pusat.',
    positions: fourBridges
  },
  {
    id: 'custom',
    name: 'Layout Kustom',
    description: 'Susunan buatan sendiri yang diimpor dari JSON.',
    positions: []
  }
]

export const LAYOUT_BY_ID = new Map<string, Layout>(LAYOUTS.map((layout) => [layout.id, layout]))

export function getLayout(id: string): Layout {
  const layout = LAYOUT_BY_ID.get(id)
  if (!layout) throw new Error(`Layout tidak dikenal: ${id}`)
  return layout
}

export function validateLayout(layout: Layout): { valid: boolean; errors: string[] } {
  const errors: string[] = []
  if (layout.positions.length === 0) errors.push('Layout tidak memiliki ubin.')
  if (layout.positions.length % 2 !== 0) errors.push('Jumlah posisi harus genap agar dapat berpasangan.')
  if (layout.positions.length > 152) errors.push('Jumlah posisi maksimal adalah 152 ubin.')

  const seen = new Set<string>()
  for (const [index, position] of layout.positions.entries()) {
    const key = `${position.x}:${position.y}:${position.z}`
    if (seen.has(key)) errors.push(`Posisi ke-${index + 1} duplikat.`)
    seen.add(key)
    if (!Number.isInteger(position.x) || !Number.isInteger(position.y) || !Number.isInteger(position.z)) {
      errors.push(`Posisi ke-${index + 1} harus berupa bilangan bulat.`)
    }
    if (position.x < 0 || position.y < 0 || position.z < 0) {
      errors.push(`Posisi ke-${index + 1} tidak boleh negatif.`)
    }
  }
  return { valid: errors.length === 0, errors }
}

/** Mengimpor layout kustom dari JSON: array of {x, y, z} atau objek {positions: [...]}. */
export function parseCustomLayout(json: string, name = 'Layout Kustom'): Layout {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new Error('JSON tidak valid.')
  }
  const raw = Array.isArray(parsed)
    ? parsed
    : typeof parsed === 'object' && parsed !== null && 'positions' in parsed
      ? (parsed as { positions: unknown }).positions
      : null
  if (!Array.isArray(raw)) throw new Error('Format harus berupa array posisi atau objek dengan field positions.')
  const positions = raw.map((item, index) => {
    if (typeof item !== 'object' || item === null) throw new Error(`Posisi ke-${index + 1} bukan objek.`)
    const { x, y, z } = item as Record<string, unknown>
    if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(z)) {
      throw new Error(`Posisi ke-${index + 1} harus memiliki x, y, z berupa bilangan bulat.`)
    }
    return { x: x as number, y: y as number, z: z as number }
  })
  const layout: Layout = { id: 'custom', name, description: 'Layout kustom pengguna.', positions }
  const validation = validateLayout(layout)
  if (!validation.valid) throw new Error(validation.errors[0] ?? 'Layout tidak valid.')
  return layout
}

/** Contoh level kustom yang bisa dipakai pemain sebagai referensi. */
export const CUSTOM_LAYOUT_EXAMPLE = JSON.stringify(
  grid(6, 4, 0).concat(grid(4, 2, 1, 2, 1)),
  null,
  2
)
