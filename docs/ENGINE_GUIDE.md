# Panduan Teknis Mesin Mahjong Pro Indonesia

Dokumen ini menjelaskan cara kerja mesin game di folder `src/game/`. Cocok untuk developer yang ingin memahami, menguji, atau mengubah aturan tanpa merusak jaminan "papan selalu bisa diselesaikan".

Seluruh antarmuka dan pesan mesin memakai Bahasa Indonesia.

---

## Peta singkat

| Sub-sistem | Folder | Fungsi utama |
| --- | --- | --- |
| Geometri | `src/game/engine/geometry.ts` | Menentukan ubin bebas/terkunci |
| Dek & definisi ubin | `src/game/engine/tiles.ts` | 34 jenis utama + 8 bonus,-label Indonesia |
| RNG deterministik | `src/game/engine/random.ts` | Seed, hash, shuffle yang bisa diulang |
| Papan Solitaire | `src/game/solitaire/board.ts` | State, klik, pasangan, hint, shuffle, undo, simpan |
| Generator | `src/game/solitaire/generator.ts` | Pembangkitan solvable + verifikasi solusi |
| Layout | `src/game/solitaire/layouts.ts` | 8 entri layout, validasi, import JSON |
| Pasangan | `src/game/solitaire/pairs.ts` | Daftar pasangan yang bisa diambil sekarang |
| Strategi | `src/game/solitaire/strategy.ts` | Basic / Smart / Expert + tingkat kesulitan papan |
| Level | `src/game/levels/catalog.ts` | 120 level, Quick Game, Tantangan Harian |
| Skor Solitaire | `src/game/scoring/score.ts` | Poin, combo, bintang, XP |
| Klasik | `src/game/classic/` | 136 ubin, Chow/Pung/Kong/Mahjong, AI lokal |
| Tutorial | `src/game/tutorial/content.ts` | 10 langkah belajar |

---

## 1. Geometri aturan bebas

Koordinat memakai **satuan setengah ubin**. Satu ubin menempati area `2 × 2` satuan:

- `x` bertambah ke kanan
- `y` bertambah ke bawah
- `z` bertambah ke atas (lapisan)

Dua ubin dikatakan tumpang tindih secara horizontal jika `Math.abs(a.x - b.x) < 2`, dan vertikal jika `Math.abs(a.y - b.y) < 2`.

### Syarat bebas

Sebuah ubin **bebas** jika:

1. belum diambil (`removed === false`),
2. **tidak tertutup** ubin lain di atasnya (`other.z > tile.z` dan tumpang tindih x/y), **DAN**
3. **minimal satu sisi kiri atau kanan terbuka**.

Sisi diblokir jika ada ubin lain pada `z` sama, tepat di `x - 2` (kiri) atau `x + 2` (kanan), dan tumpang tindih secara vertikal.

Secara ringkas:

```ts
isFreeTile(tile, tiles) =
  !tile.removed
  && !isCovered(tile, tiles)
  && (!hasSideBlocker(tile, tiles, 'left') || !hasSideBlocker(tile, tiles, 'right'))
```

Perhatikan kata **OR**: jika kiri terbuka **atau** kanan terbuka, ubin sudah bebas. Ubin baru locked jika tertutup, atau **kedua** sisinya terhalang. Fungsi `lockReason()` menghasilkan pesan Indonesia yang sesuai:

- `"Ubin ini masih tertutup ubin di atasnya."`
- `"Sisi kiri dan kanan ubin ini masih terhalang."`

`selectTile()` menolak ubin terkunci tanpa mengubah papan; `tryMatch()` juga memeriksa ulang kebebasan kedua ubin sebelum menghapusnya.

---

## 2. Generator solvable dan shuffle aman

### Reverse placement generation

`generateSolvableBoard(layout, seed)` tidak mengacak ubin lalu berharap papan bisa diselesaikan. Caranya dibalik:

1. Validasi layout (`validateLayout`): jumlah posisi genap, maksimal 152, tidak duplikat, bilangan bulat, non-negatif.
2. Siapkan semua posisi sebagai ubin "masih ada" dengan `typeId` kosong.
3. Pada setiap langkah, cari ubin yang **sedang bebas** di sisa papan.
4. Pilih dua ubin bebas secara acak, beri keduanya `typeId` identik dari kumpulan pasangan, lalu tandai keduanya sebagai `removed`.
5. Catat pasangan `(uid1, uid2)` ke `solution`.
6. Ulangi sampai semua posisi terisi, lalu kembalikan status `removed = false` untuk semua ubin.

Karena setiap pasangan diberikan pada saat kedua ubinya benar-benar bebas, urutan `solution` yang tercatat adalah urutan pengambilan yang valid. Menghapus ubin hanya dapat membuka ubin lain, sehingga kebebasan langkah sebelumnya tetap berlaku saat solusi diputar ulang dari awal.

Jika suatu percobaan menemui jalan buntu (kurang dari dua ubin bebas), generator mencoba ulang dengan `attempt` berbeda hingga 400 kali. Layout bawaan 144 ubin menghasilkan 72 pasangan.

### `verifySolution(tiles, solution)`

Fungsi ini memverifikasi solusi dengan aturan yang **sama seperti UI**:

- mencari ubin berdasarkan `uid`,
- menolak uid sama, ubin sudah removed, atau jenis berbeda,
- memeriksa `isFreeTile()` pada state simulasi saat itu,
- menandai ubin sebagai removed satu per satu,
- mengembalikan `true` hanya jika semua ubin akhirnya removed.

Status `removed` yang sudah ada **dipertahankan**, sehingga fungsi ini juga bisa memverifikasi shuffle pada papan yang baru sebagian dibersihkan.

### Shuffle aman

`reshuffleBoard(tiles, seed)`:

- hanya mengambil ubin yang belum removed,
- mempertahankan `uid` dan jumlah pasangan yang tersisa,
- menjalankan reverse placement lagi pada posisi yang masih ada (maksimal 300 percobaan),
- mengembalikan papan baru + solusi baru.

`useShuffle()` di `board.ts` memastikan masih ada pasangan tersedia setelah shuffle, menambah `shufflesUsed`, menyimpan snapshot untuk undo, dan menolak shuffle bila kuota habis. Jadi "Acak Ubin" tidak sekadar menukar wajah ubin; susunan hasilnya dijamin solvable.

### Contoh

```ts
import { generateSolvableBoard, reshuffleBoard, verifySolution } from './game/solitaire/generator'
import { getLayout } from './game/solitaire/layouts'

const layout = getLayout('turtle')
const board = generateSolvableBoard(layout, 'mhjp-level-1-pemula-turtle')

console.log(board.tiles.length)                       // 144
console.log(board.solution.length)                    // 72
console.log(verifySolution(board.tiles, board.solution)) // true

const shuffled = reshuffleBoard(board.tiles, 'acak-1')
console.log(verifySolution(shuffled.tiles, shuffled.solution)) // true
```

---

## 3. Seed deterministik

`src/game/engine/random.ts` memakai:

- `hashSeed(input)` — hash FNV-1a 32-bit atas `String(input)`,
- `mulberry32(seed)` — PRNG ringan dan stabil,
- `createRng(seed, attempt = 0)` — `hashSeed(seed)` ditambah `attempt * 0x9e3779b9` (konstanta emas) agar tiap percobaan berbeda tetapi tetap dapat diulang,
- `shuffleArray(items, rng)` — Fisher–Yates dengan RNG tersebut,
- `dailySeed(date)` — `daily-YYYYMMDD` memakai **tanggal lokal** perangkat, bukan UTC.

Konsekuensi:

| Mode | Seed | Dapat diulang? |
| --- | --- | --- |
| Adventure | `mhjp-level-<n>-<difficulty>-<layout>` | Ya |
| Tantangan Harian | `daily-YYYYMMDD` | Ya, untuk tanggal lokal sama |
| Quick Game (UI) | `quick-...-${Date.now()}` | Tidak; sengaja berbeda tiap kali |
| Klasik (UI) | `klasik-${Date.now()}` | Tidak; tetapi API bisa menerima seed tetap |
| AI Klasik | hash dari `seed:turnCount:key` | Ya, tidak memakai `Math.random()` |

Test memastikan seed yang sama menghasilkan papan/tangan yang persis sama.

---

## 4. Layout: 8 entri

`LAYOUTS` berisi delapan entri. Tujuh di antaranya adalah pola bawaan berisi **144 posisi (72 pasangan)**; satu entri adalah slot `custom` yang diisi pengguna lewat JSON.

| ID | Nama | Bentuk |
| --- | --- | --- |
| `turtle` | Penyu | Layout klasik empat lapisan |
| `dragon` | Naga | Susunan memanjang, lapisan tinggi di tengah |
| `pyramid` | Piramida | Basis lebar menyempit ke puncak |
| `fortress` | Benteng | Dinding tebal dengan menara tengah |
| `butterfly` | Kupu-kupu | Dua sayap simetris dan tubuh tengah |
| `spider` | Laba-laba | Tubuh berlapis dengan delapan kaki |
| `four-bridges` | Empat Jembatan | Empat jembatan mengelilingi pusat |
| `custom` | Layout Kustom | Diisi dari JSON pemain; awalnya kosong |

`parseCustomLayout(json, name)` menerima:

- array `[{ "x": 0, "y": 0, "z": 0 }, ...]`, atau
- objek `{ "positions": [...] }`.

Aturan validasi: jumlah genap, maksimal 152 posisi, `x/y/z` bilangan bulat, tidak negatif, tidak duplikat. Contoh bisa dilihat di `src/game/levels/levels.sample.json` dan `CUSTOM_LAYOUT_EXAMPLE` di `layouts.ts` (papan 32 ubin: grid 6×4 ditambah 4×2 di lapisan 1).

---

## 5. Dek: 34 jenis × 4 + 8 bonus × 2

`TILE_DEFINITIONS` terdiri dari:

- 3 suit (`bamboo`, `dots`, `characters`) × 9 nilai = **27 jenis**,
- 4 angin (Timur, Selatan, Barat, Utara) = **4 jenis**,
- 3 naga (Merah, Hijau, Putih) = **3 jenis**,

total **34 jenis utama**. Ditambah 4 bunga dan 4 musim = **8 jenis bonus**.

`buildStandardPairs()` menghasilkan:

```text
34 jenis × 4 salinan / 2 = 68 pasangan
8 bonus  × 2 salinan / 2 =  8 pasangan
                           ------------
                           76 pasangan = 152 ubin
```

Papan bawaan memakai 144 ubin (72 pasangan), jadi dek masih menyisakan 4 pasangan cadangan. Bunga dan musim **sengaja dipasangkan dengan jenis yang identik**, bukan aturan "bunga apa pun bisa cocok dengan bunga apa pun". Ini membuat satu aturan "dua ubin identik" berlaku konsisten di seluruh Solitaire.

Nama ubin memakai label Indonesia seperti `Bambu Satu`, `Lingkaran Tujuh`, `Angin Timur`, `Naga Merah`, `Bunga Plum`, `Musim Semi`.

---

## 6. Strategy Assistant: tiga tier

`findStrategyHint(tiles, tier)` mengembalikan `StrategyHint | null` berisi dua uid, `typeId`, alasan Bahasa Indonesia, `confidence` (0–100), dan `tier`.

```
confidence adalah skor heuristik internal, BUKAN probabilitas menang.
```

| Tier | Cara kerja | Skor |
| --- | --- | --- |
| `basic` | Ambil pasangan bebas pertama dari `getAvailablePairs()` | 55 |
| `smart` | Simulasikan penghapusan tiap pasangan; urutkan berdasarkan sisa pasangan → ubin baru terbuka → lapisan tertinggi | `45 + min(45, nextPairs*6 + unlocked*3)` |
| `expert` | Seperti smart, lalu lihat satu langkah lanjutan terbaik dari tiap hasil | `40 + min(55, nextPairs*8 + unlocked*4 + bestFollowUp*3 + layerBonus*2)` |

`unlocked` dihitung dari selisih jumlah ubin bebas setelah penghapusan dibanding kondisi sebelum penghapusan. `layerBonus` adalah lapisan `z` tertinggi dari dua ubin yang diambil.

**Expert bukan solver optimal.** Ia hanya melihat dua langkah ke depan dan memakai perkiraan lokal. Ia tidak melakukan pencarian menyeluruh, tidak menjamin menang, dan bisa salah memilih pada posisi sulit. Alasan yang ditampilkan ke pemain sudah menyatakan hal ini secara terbuka.

`getBoardDifficulty(tiles)` melengkapi info UI:

```text
ratio = pasangan tersedia / (ubin tersisa / 2)
score = clamp(100 - ratio*70 - layers*3, 0, 100)
label = <25 Sangat mudah, <50 Sedang, <75 Menantang, else Sulit
```

---

## 7. State Solitaire dan alur langkah

`createSolitaireState(options)` membentuk state awal: papan dari generator, `score = 0`, `maxHints`/`maxShuffles` dari level, `solution` dari generator, dan pesan awal `"Pilih dua ubin identik yang bebas."`.

Fungsi utama di `board.ts` bersifat murni (state lama tidak dimutasi):

| Fungsi | Efek |
| --- | --- |
| `selectTile(state, uid)` | Memilih, membatalkan, memindah pilihan, atau langsung mencocokkan |
| `tryMatch(state, a, b)` | Memvalidasi identik + bebas, menghapus pasangan, menghitung skor/combo, menentukan menang/blocked/lost |
| `undoMove(state)` | Mengembalikan snapshot terakhir (ubin, skor, combo, hint, shuffle, solusi); riwayat dibatasi 100 langkah |
| `useHint(state, tier)` | Menandai pasangan saran, menambah `hintsUsed`, menolak bila kuota habis |
| `useShuffle(state)` | Menyusun ulang papan aman, menambah `shufflesUsed` |
| `tickTimer(state)` | Memperbarui `elapsedMs`, kalah bila waktu habis |
| `restartGame(state)` | Membuat ulang papan dari `seedLabel` yang sama |
| `serializeGame` / `restoreGame` | Simpan/pulihkan ke IndexedDB lewat `SavedGame` versi 1 |

Jika tidak ada pasangan tersedia, `blocked = true`. Pemain kalah hanya bila kuota shuffle juga habis. Mode tanpa waktu (`timeLimitMs: null`) tidak pernah kalah karena waktu.

---

## 8. Skor, bintang, dan XP (Solitaire)

Dari `src/game/scoring/score.ts`, dengan `d = DIFFICULTY_ORDER[difficulty]` (Pemula 0 … Ahli 4):

```text
matchPoints:
  base      = 100 + d*15
  comboMult = min(3, 1 + max(0, combo-1)*0.25)
  speed     = max(0, 60 - detikSejakPasanganTerakhir*5)
  pressure  = ada batas waktu ? 20 : 0
  poin      = round((base + speed + pressure) * comboMult)

winBonus:
  speedFactor = tanpa batas waktu ? max(0, 3000 - detik*20)
                                  : max(0, sisaDetik*25)
  efficiency  = max(0, pairCount*2 - moves) * 30
  bonus       = round((500 + speedFactor + efficiency) * (1 + d*0.2))
```

Combo dihitung jika pasangan berikutnya terjadi dalam **5 detik** (`COMBO_WINDOW_MS = 5000`).

Bintang:

- **3**: tanpa hint/shuffle, tepat waktu, langkah efisien (`moves <= pairCount + max(2, 10% pairCount)`)
- **2**:total bantuan ≤ 2 dan tepat waktu
- **1**: lainnya

XP: `round(baseXp * (0.6 + stars*0.2) * (1 + d*0.15))`. Mode Adventure menyimpan bintang/waktu/skor terbaik; mode Harian menandai `dailyClaimed`.

---

## 9. Mahjong Klasik: 136 ubin dan AI lokal

`src/game/classic/` mengimplementasikan empat pemain dengan tiga AI lokal. Tidak ada jaringan atau server.

### Dek dan giliran

- **136 ubin** = 34 jenis × 4 salinan. Bunga/musim **tidak dipakai**.
- Tiap pemain menerima **13 ubin**; sisa 84 ubin menjadi dinding.
- Pemain 0 (Anda) adalah dealer dan bergerak lebih dulu.
- Fase: `drawing` → `discarding` → `claiming` → `drawing` …
- `drawTile()` mengambil satu ubin dari dinding; bila menang, permainan selesai.
- `discardTile()` membuang satu ubin dan memindahkan giliran.

### Klaim

| Klaim | Syarat | Siapa boleh |
| --- | --- | --- |
| Chow | 3 ubin berurutan dalam satu suit | Hanya pemain berikutnya setelah pembuang |
| Pung | 3 ubin identik (2 dari tangan + 1 buangan) | Siapa saja |
| Kong | 4 ubin identik (3 dari tangan + 1 buangan) | Siapa saja |
| Mahjong | Buangan melengkapi 4 set + 1 pasangan | Siapa saja |

Setelah klaim berhasil (kecuali Mahjong), giliran berpindah ke pemain yang mengklaim dan ia **wajib membuang** ubin. `passClaims()` melanjutkan ke pemain berikutnya. **Kong tidak mengambil ubin pengganti** dari dinding—ini penyederhanaan yang disengaja.

`isWinningHand(tiles, melds)` memeriksa `4 - melds.length` set dari sisa ubin plus satu pasangan. Urutan hanya berlaku untuk tiga suit bernilai 1–9; angin/naga hanya bisa membentuk triplet/pasangan.

### Skor Klasik

Nilai bawaan `DEFAULT_CLASSIC_RULES` dapat diubah lewat `normalizeRules()`:

| Aturan | Nilai |
| --- | --- |
| Skor dasar + bonus menang | 20 + 10 |
| Chow / Pung / Kong | 1 / 4 / 8 |
| Pengali set kehormatan (angin/naga) | ×2 |
| Bonus set atau pasangan naga | +6 |
| Bonus set atau pasangan angin | +4 |
| Bonus menang dengan draw sendiri | +5 |

Ini adalah skor sederhana, **bukan daftar yaku regional lengkap**.

### AI lokal

`src/game/classic/ai.ts` memakai heuristik deterministik:

- `tilePotential()` menilai potensi pasangan, triplet, dan urutan.
- `chooseAiDiscard()` membuang ubin yang paling sedikit merusak potensi tangan; angin/naga tunggal mendapat penalti kecil.
- `chooseAiClaim()` mengambil Mahjong bila mungkin, atau klaim bila keuntungan `handStrength` ≥ 1,5.
- Semua hasil imbang dipecah oleh `hashSeed(seed:turnCount:key)` — **tanpa `Math.random()`**.
- `aiTakeTurn()` tidak pernah menggerakkan pemain manusia.

Satu test melakukan simulasi 40 langkah dan membuktikan hasilnya dapat diulang.

---

## 10. Contoh pemakaian API TypeScript

Contoh diasumsikan berada di dalam folder `src/`, sehingga import relatif dimulai dengan `./game/...`.

### Solitaire

```ts
import { createSolitaireState, selectTile, useHint, useShuffle, undoMove } from './game/solitaire/board'
import { generateSolvableBoard, verifySolution } from './game/solitaire/generator'
import { getLayout } from './game/solitaire/layouts'
import { findStrategyHint, getBoardDifficulty } from './game/solitaire/strategy'
import { isFreeTile, lockReason } from './game/engine/geometry'

const seed = 'mhjp-level-1-pemula-turtle'
const layout = getLayout('turtle')

// 1) Papan + bukti solusi
const board = generateSolvableBoard(layout, seed)
if (!verifySolution(board.tiles, board.solution)) throw new Error('Solusi tidak valid')

// 2) State game
let state = createSolitaireState({ layoutId: layout.id, seed, mode: 'practice' })
const [firstUid, secondUid] = board.solution[0]!

const first = state.tiles.find((tile) => tile.uid === firstUid)!
console.log(isFreeTile(first, state.tiles), lockReason(first, state.tiles))

state = selectTile(state, firstUid)
state = selectTile(state, secondUid)
console.log(state.matchedPairs, state.score, state.status)

// 3) Bantuan strategi (Expert tetap heuristik)
const hint = findStrategyHint(state.tiles, 'expert')
console.log(hint?.reason, hint?.confidence)
console.log(getBoardDifficulty(state.tiles).label)

// 4) Shuffle aman + undo
state = useShuffle(state)
state = undoMove(state)
```

### Layout kustom

```ts
import { parseCustomLayout, validateLayout } from './game/solitaire/layouts'
import { generateSolvableBoard, verifySolution } from './game/solitaire/generator'

const layout = parseCustomLayout(
  '[{"x":0,"y":0,"z":0},{"x":2,"y":0,"z":0},{"x":4,"y":0,"z":0},{"x":6,"y":0,"z":0}]',
  'Baris Kustom',
)
console.log(validateLayout(layout).valid) // true

const board = generateSolvableBoard(layout, 'seed-kustom')
console.log(verifySolution(board.tiles, board.solution)) // true
```

### Seed & daily challenge

```ts
import { createRng, dailySeed, hashSeed, shuffleArray } from './game/engine/random'

const seed = dailySeed(new Date()) // daily-YYYYMMDD (tanggal lokal)
console.log(hashSeed(seed))

const rng = createRng(seed, 0)
const order = shuffleArray(['a', 'b', 'c', 'd'], rng)
console.log(order) // sama setiap kali untuk seed + attempt yang sama
```

### Klasik

```ts
import {
  createClassicGame,
  drawTile,
  discardTile,
  getClaims,
  claimTile,
  passClaims,
  aiTakeTurn,
  isWinningHand,
  scoreWinningHand,
  DEFAULT_CLASSIC_RULES,
} from './game/classic'

let game = createClassicGame('klasik-demo', DEFAULT_CLASSIC_RULES)
console.log(game.players.length, game.wall.length) // 4, 84

// Giliran manusia: ambil, lalu buang ubin pertama di tangan
game = drawTile(game)
const uid = game.players[0]!.hand[0]!.uid
game = discardTile(game, 0, uid)

// Cek klaim untuk pemain berikutnya
const options = getClaims(game, 1)
game = options.length > 0 ? claimTile(game, 1, options[0]!) : passClaims(game)

// AI bergerak otomatis sampai giliran manusia kembali
while (!game.players[game.currentPlayer]!.isAI && game.phase !== 'finished') {
  game = aiTakeTurn(game)
}

console.log(isWinningHand(game.players[0]!.hand, game.players[0]!.melds))
console.log(scoreWinningHand(game.players[0]!, game.config))
```

---

## 11. Daftar file terkait

| File | Peran |
| --- | --- |
| `src/game/types.ts` | `Tile`, `Position`, `Layout`, `LevelConfig`, `SolitaireState`, `StrategyHint` |
| `src/game/engine/geometry.ts` | `isCovered`, `hasSideBlocker`, `isFreeTile`, `getFreeTiles`, `lockReason` |
| `src/game/engine/random.ts` | `hashSeed`, `mulberry32`, `createRng`, `shuffleArray`, `dailySeed` |
| `src/game/engine/tiles.ts` | `TILE_DEFINITIONS`, `TILE_BY_ID`, `getTileDefinition`, `buildStandardPairs` |
| `src/game/solitaire/layouts.ts` | `LAYOUTS`, `getLayout`, `validateLayout`, `parseCustomLayout`, `CUSTOM_LAYOUT_EXAMPLE` |
| `src/game/solitaire/generator.ts` | `generateSolvableBoard`, `reshuffleBoard`, `verifySolution` |
| `src/game/solitaire/pairs.ts` | `getAvailablePairs`, `hasAvailablePair`, `countFreePairs` |
| `src/game/solitaire/strategy.ts` | `findStrategyHint`, `getBoardDifficulty` |
| `src/game/solitaire/board.ts` | `createSolitaireState`, `selectTile`, `tryMatch`, `undoMove`, `useHint`, `useShuffle`, `tickTimer`, `restartGame`, `serializeGame`, `restoreGame` |
| `src/game/scoring/score.ts` | `matchPoints`, `winBonus`, `calculateStars`, `xpForResult` |
| `src/game/levels/catalog.ts` | `LEVELS` (120), `getLevel`, `getQuickGameConfig`, `getDailyChallenge`, `isLevelUnlocked` |
| `src/game/classic/types.ts` | `ClassicState`, `ClassicPlayer`, `ClassicRules`, `Meld`, `ClaimOption` |
| `src/game/classic/engine.ts` | `createClassicGame`, `drawTile`, `discardTile`, `getClaims`, `claimTile`, `passClaims`, `isWinningHand`, `getWinningTiles` |
| `src/game/classic/scoring.ts` | `DEFAULT_CLASSIC_RULES`, `normalizeRules`, `scoreWinningHand` |
| `src/game/classic/ai.ts` | `tilePotential`, `handStrength`, `chooseAiDiscard`, `chooseAiClaim`, `aiTakeTurn` |
| `src/game/classic/index.ts` | Titik masuk publik: `export *` dari types/scoring/engine/ai |
| `src/game/solitaire/solitaire.test.ts` | 26 test Solitaire |
| `src/game/classic/classic.test.ts` | 16 test Klasik |
| `src/game/tutorial/content.ts` | 10 langkah tutorial interaktif |
| `src/game/levels/levels.sample.json` | Contoh konfigurasi level (referensi, bukan sumber aktif) |

> Total test: **51** (26 Solitaire + 16 Klasik + 4 state papan + 2 pencatatan hasil + 3 validasi backup). Level aktif dibangkitkan dari `catalog.ts`; file `levels.sample.json` hanya contoh dan tidak diubah oleh aplikasi.

Kembali ke [README utama](../README.md).
