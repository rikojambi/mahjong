import { describe, expect, it } from 'vitest'
import { validateBackup } from './storage'

const validPayload = {
  app: 'mahjong-pro-indonesia',
  version: 1,
  exportedAt: 1700000000000,
  data: {
    settings: {},
    progress: {},
    stats: {},
    achievements: {},
    'daily-claimed': {},
    leaderboard: [],
    history: [],
    'saved-game': null
  }
}

describe('validasi backup', () => {
  it('menerima backup dengan format lengkap', () => {
    expect(validateBackup(JSON.stringify(validPayload)).valid).toBe(true)
  })

  it('menolak JSON rusak dan format aplikasi lain', () => {
    expect(validateBackup('{').valid).toBe(false)
    expect(validateBackup(JSON.stringify({ ...validPayload, app: 'aplikasi-lain' })).valid).toBe(false)
  })

  it('menolak entri dengan tipe yang salah sebelum data dihapus', () => {
    const invalid = {
      ...validPayload,
      data: { ...validPayload.data, history: { bukan: 'array' } }
    }
    const result = validateBackup(JSON.stringify(invalid))
    expect(result.valid).toBe(false)
    expect(result.message).toContain('history')
  })
})
