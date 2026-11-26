/** PRNG deterministik agar level, papan, dan daily challenge dapat diulang. */

export function hashSeed(input: string | number): number {
  const text = String(input)
  let hash = 2166136261 >>> 0
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619) >>> 0
  }
  return hash >>> 0
}

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createRng(seed: string | number, attempt = 0): () => number {
  const base = hashSeed(seed)
  // Konstanta emas memisahkan percobaan tanpa mengubah determinisme.
  return mulberry32((base + Math.imul(attempt, 0x9e3779b9)) >>> 0)
}

export function shuffleArray<T>(items: readonly T[], rng: () => number): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    const a = result[i]!
    const b = result[j]!
    result[i] = b
    result[j] = a
  }
  return result
}

export function randomInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1))
}

/** Seed harian lokal (bukan UTC) agar tantangan berganti sesuai hari pengguna. */
export function dailySeed(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `daily-${year}${month}${day}`
}
