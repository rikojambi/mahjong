/** Adapter IndexedDB sederhana dengan fallback localStorage untuk lingkungan tanpa IDB. */

const DB_NAME = 'mahjong-pro-indonesia'
const DB_VERSION = 1
const STORE = 'kv'
const FALLBACK_PREFIX = 'mahjong-kv:'

let dbPromise: Promise<IDBDatabase> | null = null

function canUseIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined'
}

function canUseLocalStorage(): boolean {
  return typeof localStorage !== 'undefined'
}

function fallbackGet(key: string): unknown {
  if (!canUseLocalStorage()) return undefined
  const raw = localStorage.getItem(FALLBACK_PREFIX + key)
  return raw === null ? undefined : JSON.parse(raw)
}

function fallbackSet(key: string, value: unknown): void {
  if (canUseLocalStorage()) localStorage.setItem(FALLBACK_PREFIX + key, JSON.stringify(value))
}

function fallbackDelete(key: string): void {
  if (canUseLocalStorage()) localStorage.removeItem(FALLBACK_PREFIX + key)
}

function openDb(): Promise<IDBDatabase> {
  if (!canUseIndexedDb()) return Promise.reject(new Error('IndexedDB tidak tersedia'))
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION)
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error ?? new Error('Gagal membuka IndexedDB'))
    })
  }
  return dbPromise
}

function fromRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Operasi IndexedDB gagal'))
  })
}

export async function idbGet<T>(key: string): Promise<T | undefined> {
  if (!canUseIndexedDb()) return fallbackGet(key) as T | undefined
  try {
    const db = await openDb()
    const tx = db.transaction(STORE, 'readonly')
    const value = await fromRequest(tx.objectStore(STORE).get(key))
    return value === undefined ? undefined : (value as T)
  } catch {
    return fallbackGet(key) as T | undefined
  }
}

export async function idbSet<T>(key: string, value: T): Promise<void> {
  if (!canUseIndexedDb()) {
    fallbackSet(key, value)
    return
  }
  try {
    const db = await openDb()
    const tx = db.transaction(STORE, 'readwrite')
    await fromRequest(tx.objectStore(STORE).put(value, key))
  } catch {
    fallbackSet(key, value)
  }
}

export async function idbDelete(key: string): Promise<void> {
  if (!canUseIndexedDb()) {
    fallbackDelete(key)
    return
  }
  try {
    const db = await openDb()
    const tx = db.transaction(STORE, 'readwrite')
    await fromRequest(tx.objectStore(STORE).delete(key))
  } catch {
    fallbackDelete(key)
  }
}

export async function idbGetAll(): Promise<Record<string, unknown>> {
  if (!canUseIndexedDb()) {
    const result: Record<string, unknown> = {}
    if (!canUseLocalStorage()) return result
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i)
      if (key?.startsWith(FALLBACK_PREFIX)) {
        result[key.slice(FALLBACK_PREFIX.length)] = JSON.parse(localStorage.getItem(key) ?? 'null')
      }
    }
    return result
  }
  try {
    const db = await openDb()
    const tx = db.transaction(STORE, 'readonly')
    const store = tx.objectStore(STORE)
    const keys = await fromRequest(store.getAllKeys())
    const values = await fromRequest(store.getAll())
    const result: Record<string, unknown> = {}
    keys.forEach((key, index) => {
      result[String(key)] = values[index]
    })
    return result
  } catch {
    return {}
  }
}

export async function idbClear(): Promise<void> {
  if (!canUseIndexedDb()) {
    if (!canUseLocalStorage()) return
    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i)
      if (key?.startsWith(FALLBACK_PREFIX)) keys.push(key)
    }
    keys.forEach((key) => localStorage.removeItem(key))
    return
  }
  try {
    const db = await openDb()
    const tx = db.transaction(STORE, 'readwrite')
    await fromRequest(tx.objectStore(STORE).clear())
  } catch {
    // Fallback dibersihkan oleh pemanggil melalui idbDelete bila diperlukan.
  }
}
