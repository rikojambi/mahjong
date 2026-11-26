# Mahjong Pro Indonesia

Game Mahjong berbahasa Indonesia yang berjalan di browser, **offline-first**, dan bisa dipasang sebagai **PWA** (Progressive Web App). Tidak perlu akun, tidak perlu server, dan tidak perlu internet setelah aset aplikasi tersimpan di perangkat.

Proyek ini berisi dua cara main utama:

- **Mahjong Solitaire**: mencocokkan dua ubin identik yang bebas sampai papan kosong. Papan dijamin bisa diselesaikan karena dibangkitkan dengan cara khusus.
- **Mahjong Klasik**: empat pemain (Anda + 3 AI lokal) dengan giliran ambil–buang, klaim Chow/Pung/Kong, dan kemenangan Mahjong.

> Status pengembangan: `npm run typecheck`, **51 test Vitest**, dan `npm run build` (dengan `vite-plugin-pwa`) sudah lolos pada lingkungan pengembangan.

---

## Ringkasan fitur

| Fitur | Penjelasan singkat | Catatan |
| --- | --- | --- |
| Solitaire solvable | Papan dibangkitkan dari solusi yang sudah terbukti valid | Generator "reverse placement", bukan sekadar mengacak ubin |
| 7 layout bawaan + layout kustom | Penyu, Naga, Piramida, Benteng, Kupu-kupu, Laba-laba, Empat Jembatan, plus slot kustom dari JSON | Total 8 entri layout di katalog; 7 layout bawaan masing-masing 144 ubin |
| 120 level Adventure | Lima tingkat kesulitan, unlock bertahap, level bonus tiap 10 level | Progres bintang, waktu terbaik, dan skor terbaik disimpan lokal |
| Quick Game | Pilih ukuran papan dan target waktu 2/3/5/10 menit | Seed memakai waktu saat ini, jadi papan tidak identik tiap kali |
| Tantangan Harian | Satu papan per hari berdasarkan tanggal lokal perangkat | Semua pemain dengan tanggal sama mendapat papan sama |
| Multiplayer lokal | Dua pemain bergantian dalam **satu perangkat** | **Bukan** multiplayer online; leaderboard juga lokal |
| Mahjong Klasik | 136 ubin, 3 lawan AI lokal, Chow/Pung/Kong/Mahjong | Aturan dan skor disederhanakan, bukan yaku regional lengkap |
| Tutorial interaktif | 10 langkah berbahasa Indonesia dengan demo papan mini | Bisa langsung dipraktikkan |
| Strategy Assistant | Tiga tingkat: Basic, Smart, Expert | Expert memakai heuristik 2 langkah, **bukan solver optimal** |
| Bantuan bermain | Hint, acak ulang aman, undo, jeda, mulai ulang | Jumlah hint/acak tergantung tingkat kesulitan level |
| Skor, combo, bintang, XP | Skor memperhitungkan combo, kecepatan, dan kesulitan | Lihat `docs/ENGINE_GUIDE.md` untuk detail rumus |
| Statistik & achievement | Riwayat, rekor, streak, 7 badge, level pemain | Semua tersimpan di IndexedDB perangkat |
| Pengaturan tampilan & aksesibilitas | Tema, latar, desain/ukuran ubin, animasi, mode buta warna, petunjuk keyboard | Cocok untuk layar sentuh/Interactive Flat Panel |
| Audio | Efek suara dan musik ambient sintesis | Dihasilkan di browser, tidak mengunduh file audio |
| PWA offline | Manifest, service worker, ikon, pembaruan otomatis | Service worker aktif pada build/preview; tidak pada `npm run dev` |
| Backup JSON | Export/import data lewat halaman Pengaturan | Cara memindahkan progres antar-perangkat |

---

## Stack teknologi

| Lapisan | Pilihan |
| --- | --- |
| UI | React 19 + TypeScript 5.9 |
| Build | Vite 8 |
| Styling | Tailwind CSS v4 lewat plugin `@tailwindcss/vite` |
| Testing | Vitest 5 (51 test) |
| PWA | `vite-plugin-pwa` 2 + Workbox (caching otomatis) |
| Penyimpanan | IndexedDB (`mahjong-pro-indonesia`), fallback `localStorage` |
| Routing | Hash router sederhana (`#/home`, `#/game`, dll.) |
| Ikon PWA | Generator PNG murni Node: `npm run icons` |

Karena memakai **hash router**, aplikasi bisa di-host di subfolder tanpa perlu aturan rewrite URL dari server.

---

## Perintah npm

Prasyarat: **Node.js modern**. Direkomendasikan **Node 24 LTS**. Vite 8 membutuhkan Node `^20.19.0` atau `>=22.12.0`; Vitest 5 membutuhkan Node `^22.12.0`, `^24.0.0`, atau `>=26.0.0`. Agar semua perintah berjalan, pakai **Node 24 LTS**. Cek dengan:

```powershell
node -v
npm -v
```

Dari folder proyek:

```powershell
npm install
npm run dev
```

| Perintah | Fungsi | Alamat/default |
| --- | --- | --- |
| `npm install` | Memasang dependensi dari `package-lock.json` | Folder `node_modules/` |
| `npm run dev` | Menjalankan server pengembangan Vite | http://localhost:5173 |
| `npm run test` | Menjalankan seluruh test sekali jalan (51 test) | Output di terminal |
| `npm run test:watch` | Menjalankan test dalam mode watch saat mengedit | Tekan `Q` untuk keluar |
| `npm run typecheck` | Memeriksa tipe TypeScript tanpa menghasilkan file | Cepat, cocok sebelum commit |
| `npm run build` | Type-check lalu membuat bundle produksi ke folder `dist/` | Termasuk service worker PWA |
| `npm run preview` | Menyajikan hasil `dist/` untuk uji produksi | http://localhost:4173 |
| `npm run icons` | Menulis ulang ikon PNG di `public/icons/` | Deterministik, tanpa dependency ekstra |

Contoh menjalankan di port lain atau dari perangkat lain dalam jaringan:

```powershell
npm run dev -- --port 5174
npm run dev -- --host 0.0.0.0
npm run preview -- --host 0.0.0.0
```

> Untuk instalasi Windows lengkap, lihat [`docs/INSTALL-WINDOWS.md`](docs/INSTALL-WINDOWS.md). Untuk menjalankan, menguji, dan membangun aplikasi, lihat [`docs/RUN-AND-BUILD.md`](docs/RUN-AND-BUILD.md). Untuk PWA di Android/Windows, lihat [`docs/PWA-ANDROID-WINDOWS.md`](docs/PWA-ANDROID-WINDOWS.md).

---

## Struktur folder

```text
open26g/
├── README.md                    ← dokumentasi ini
├── docs/
│   ├── INSTALL-WINDOWS.md       ← panduan instalasi Windows 10/11
│   ├── RUN-AND-BUILD.md         ← panduan dev, test, build, deploy statis
│   ├── PWA-ANDROID-WINDOWS.md   ← panduan pasang PWA & kelola data
│   └── ENGINE_GUIDE.md          ← dokumentasi teknis mesin game
├── index.html                   ← entry HTML
├── package.json                 ← script & dependensi
├── package-lock.json            ← kunci versi dependensi
├── vite.config.ts               ← Vite, Tailwind, Vitest, dan VitePWA
├── tsconfig*.json               ← konfigurasi TypeScript
├── scripts/
│   └── generate-icons.mjs       ← pembuat ikon PWA
├── public/
│   ├── favicon.svg
│   └── icons/                   ← icon-192, icon-512, maskable-512
└── src/
    ├── main.tsx                 ← mount React + GameDataProvider
    ├── App.tsx                  ← router halaman & navigasi utama
    ├── index.css                ← Tailwind v4 + tema CSS variables
    ├── pages/                   ← Home, Adventure, QuickGame, Daily,
    │                              Multiplayer, Classic, Game, Tutorial,
    │                              Stats, Achievements, Settings
    ├── components/              ← MahjongBoard, TileFace, TopBar, Modal
    ├── hooks/                   ← useHashRoute, useGameData, useTimer
    ├── database/
    │   └── idb.ts               ← adapter IndexedDB + fallback localStorage
    ├── services/                ← storage, gameResults, achievements, audio
    ├── utils/
    │   └── format.ts            ← format angka/waktu/tanggal bahasa Indonesia
    └── game/
        ├── types.ts             ← tipe inti (Tile, Layout, LevelConfig, ...)
        ├── engine/              ← geometry, random, tiles
        ├── solitaire/           ← board, generator, layouts, pairs, strategy
        ├── classic/             ← engine, scoring, ai, types
        ├── levels/              ← katalog 120 level + contoh JSON
        ├── scoring/             ← skor, bintang, XP Solitaire
        └── tutorial/            ← materi 10 langkah tutorial
```

---

## Daftar mode dan rute

| Mode | Rute | Ringkasan |
| --- | --- | --- |
| Beranda | `#/home` | Dashboard, lanjutkan game, pintasan semua mode |
| Adventure | `#/adventure` | 120 level bertahap + editor layout kustom JSON |
| Main Cepat | `#/quick` | Pilih ukuran papan dan target waktu |
| Tantangan Harian | `#/daily` | Papan deterministik berdasarkan tanggal lokal |
| Multiplayer Lokal | `#/multiplayer` | Dua pemain bergantian satu perangkat + leaderboard lokal |
| Klasik | `#/classic` | Empat pemain, tiga AI lokal, aturan Chow/Pung/Kong |
| Cara Main | `#/tutorial` | Tutorial 10 langkah dengan praktik langsung |
| Statistik | `#/stats` | Rekor, rata-rata, dan riwayat permainan |
| Achievement | `#/achievements` | 7 badge dan level pemain dari XP |
| Pengaturan | `#/settings` | Tampilan, audio, aksesibilitas, backup JSON |
| Permainan | `#/game` | Papan Solitaire aktif; memulihkan game tersimpan bila ada, membuka Adventure bila tidak ada |

Semua teks antarmuka menggunakan Bahasa Indonesia.

---

## Cara main singkat

### Solitaire

1. Buka `#/home`, lalu pilih **Play Now** atau mode lain.
2. Ketuk ubin yang **bebas**: tidak tertutup ubin di atasnya **dan** minimal salah satu sisi (kiri atau kanan) terbuka.
3. Ketuk ubin kedua yang **gambar dan angkanya identik**. Pasangan akan hilang dan poin bertambah.
4. Bersihkan seluruh papan. Untuk level Adventure, selesaikan dalam target waktu/langkah bila ada agar mendapat lebih banyak bintang.
5. Gunakan tombol **Undo**, **Bantuan**, **Acak**, **Jeda**, atau **Mulai Ulang** di panel kanan. Keyboard: `H` = hint, `R` = acak, `Ctrl+Z` = undo, `Esc` = jeda.

### Klasik

1. Buka `#/classic`, lalu tekan **Ambil Ubin** saat giliran Anda.
2. Ketuk satu ubin di tangan untuk membuangnya.
3. Jika buangan bisa diklaim (Chow/Pung/Kong/Mahjong), tombol klaim akan muncul; gunakan **Lewati Klaim** untuk melanjutkan.
4. Lawan AI bergerak otomatis. Menang bila tangan terbentuk dari **4 set + 1 pasangan**.

### Bantuan strategi

Atur tingkat di `#/settings` → **Tingkat bantuan strategi**:

- **Basic**: menunjukkan pasangan bebas pertama yang ditemukan.
- **Smart**: memilih pasangan yang menyisakan paling banyak pilihan berikutnya.
- **Expert**: mengevaluasi dua langkah dengan heuristik lokal. Lebih cerdas secara empiris, tetapi **tidak menjamin langkah optimal atau kemenangan**.

Detail algoritma ada di [`docs/ENGINE_GUIDE.md`](docs/ENGINE_GUIDE.md).

---

## Offline, PWA, dan data

- `npm run dev` **tidak** mendaftarkan service worker (`devOptions.enabled = false`). Ini disengaja agar pengembangan tidak memakai aset lama yang tersimpan di cache.
- `npm run build` menghasilkan `dist/` lengkap dengan manifest dan service worker. `npm run preview` menyajikan build tersebut di `http://localhost:4173` sehingga tombol **Install** bisa muncul di Chrome/Edge.
- Instalasi PWA memerlukan **HTTPS atau localhost**. Alamat LAN seperti `http://192.168.x.x:4173` bukan secure context untuk service worker.
- Setelah dipasang dan aset berhasil di-cache, aplikasi bisa dibuka tanpa internet. Data progres disimpan di **IndexedDB per perangkat dan per browser**; tidak ada sinkronisasi akun.
- Untuk memindahkan progres: `#/settings` → **Export JSON**, simpan file, lalu **Import JSON** di perangkat tujuan. **Reset Data** menghapus semua data lokal.

Panduan lengkap: [`docs/PWA-ANDROID-WINDOWS.md`](docs/PWA-ANDROID-WINDOWS.md).

---

## Kualitas proyek

| Pemeriksaan | Hasil yang diharapkan |
| --- | --- |
| `npm run typecheck` | Tidak ada error TypeScript |
| `npm run test` | 51 test lulus (Solitaire + Klasik) |
| `npm run build` | Build produksi berhasil, `dist/` berisi service worker PWA |
| `npm run preview` | Aplikasi produksi bisa dibuka dan dipasang sebagai PWA |

Test mencakup geometri ubin bebas, validasi layout, deterministic seed, pembangkitan papan solvable, `verifySolution`, hint tiga tier, shuffle aman, undo, serialisasi state, skor, hingga simulasi AI Klasik yang deterministik.

---

## Batasan jujur

- **Tidak ada multiplayer online aktif.** Menu "Multiplayer Lokal" hanya berarti dua pemain bergantian pada satu perangkat. Tidak ada server, login, matchmaking, atau sinkronisasi skor online. (`Multiplayer` dan leaderboard sepenuhnya lokal.)
- **Expert Strategy bukan optimal.** Tier expert adalah pencarian dua langkah dengan heuristik lokal (`nextPairs`, `unlocked`, `bestFollowUp`, `layerBonus`). Ia tidak menyelesaikan seluruh pohon permainan dan tidak menjamin menang.
- **Aturan Klasik disederhanakan.** Memakai 136 ubin, 4 set + 1 pasangan, dan Chow/Pung/Kong/Mahjong. Skor dapat diatur lewat API mesin; antarmuka memakai nilai standar. Tidak ada yaku regional lengkap, furiten, riichi, dealer lock, atau Kong pengganti ubin.
- **Solitaire memakai aturan klasik sederhana:** dua ubin harus identik. Bunga dan musim sengaja dipasangkan dengan jenis yang sama persis, bukan "bunga bebas dengan bunga lain".
- **Tantangan Harian memakai tanggal lokal**, bukan UTC. Dua perangkat dengan zona waktu berbeda bisa mendapat papan berbeda pada saat yang sama.
- **Quick Game dan mode Klasik dari UI memakai `Date.now()` sebagai seed**, jadi papan baru tidak identik setiap kali dimulai. Level Adventure dan Tantangan Harian memakai seed tetap.
- **Backup JSON adalah satu-satunya jalan memindahkan data** antar-perangkat. Menghapus data situs/browser akan menghapus progres.

---

## Troubleshooting Node modern

| Gejala | Penyebab umum | Solusi |
| --- | --- | --- |
| `node -v` menampilkan 18.x atau lebih rendah | Vite 8/Vitest 5 butuh Node modern | Pasang **Node 24 LTS** dari nodejs.org, lalu tutup dan buka ulang terminal |
| `npm run dev` gagal dengan pesan `crypto.hash is not a function` | Node terlalu lama untuk Vite 8 | Gunakan Node `^20.19.0` atau `>=22.12.0`; direkomendasikan 24 LTS |
| `npm test` gagal tetapi `npm run dev` normal | Vitest 5 mensyaratkan Node `^22.12.0`, `^24.0.0`, atau `>=26.0.0` | Upgrade ke Node 24 LTS lalu jalankan `npm install` ulang |
| `npm install` lambat/aneh setelah upgrade Node | `node_modules` dan lockfile tidak sinkron | Hapus folder `node_modules`, lalu `npm ci` (atau `npm install`) |
| `npm.ps1 cannot be loaded because running scripts is disabled` | Execution policy PowerShell | Lihat bagian Execution Policy di [`docs/INSTALL-WINDOWS.md`](docs/INSTALL-WINDOWS.md) |
| Port `5173`/`4173` sudah dipakai | Aplikasi lain/Vite lain masih berjalan | `npm run dev -- --port 5174` atau hentikan proses lama |
| Build sukses tetapi tombol Install PWA tidak muncul | Service worker tidak aktif di `dev`, atau bukan HTTPS/localhost | Pakai `npm run build` lalu `npm run preview`, buka `http://localhost:4173` |
| Data/progres hilang setelah clear browser | IndexedDB ikut terhapus | Export JSON dari Pengaturan sebelum membersihkan data situs |
| Error `EADDRINUSE` saat `npm run preview` | Port 4173 bentrok | `npm run preview -- --port 4174` |

---

## Dokumentasi lain

- [Panduan instalasi Windows 10/11](docs/INSTALL-WINDOWS.md)
- [Panduan menjalankan, test, build, dan deploy](docs/RUN-AND-BUILD.md)
- [Memasang PWA di Android & Windows](docs/PWA-ANDROID-WINDOWS.md)
- [Panduan teknis mesin game](docs/ENGINE_GUIDE.md)
