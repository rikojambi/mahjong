# Panduan Menjalankan dan Membangun Aplikasi

Panduan ini mencakup pengembangan sehari-hari, menjalankan test, membuat build produksi, dan menyajikan hasil build. Untuk instalasi Windows dari awal, baca [`INSTALL-WINDOWS.md`](INSTALL-WINDOWS.md). Untuk memasang PWA di perangkat, baca [`PWA-ANDROID-WINDOWS.md`](PWA-ANDROID-WINDOWS.md).

## Prasyarat

- **Node.js 24 LTS** (direkomendasikan). Vite 8 membutuhkan Node `^20.19.0` atau `>=22.12.0`; Vitest 5 membutuhkan Node `^22.12.0`, `^24.0.0`, atau `>=26.0.0`.
- **npm 10+** (npm 12 teruji).
- Browser modern dengan dukungan IndexedDB dan service worker (Chrome/Edge teruji).

Periksa versi:

```powershell
node -v
npm -v
```

## Menyiapkan proyek

Dari folder proyek:

```powershell
npm install
```

Gunakan `npm ci` bila `package-lock.json` sudah ada dan ingin memasang versi persis sesuai lockfile.

## Mode pengembangan

```powershell
npm run dev
```

- Alamat default: **http://localhost:5173**
- Port lain: `npm run dev -- --port 5174`
- Diakses dari perangkat lain di jaringan yang sama: `npm run dev -- --host 0.0.0.0`

Pada mode pengembangan, service worker **sengaja dinonaktifkan** agar perubahan kode tidak tertutupi aset lama dari cache. Ini normal; PWA hanya aktif pada build produksi atau `preview`.

## Test dan pemeriksaan tipe

```powershell
npm run typecheck
npm run test
npm run test:watch
```

- `npm run typecheck` memeriksa TypeScript tanpa menghasilkan file.
- `npm run test` menjalankan seluruh test sekali jalan. Saat ini **51 test** lulus (Solitaire, Klasik, state papan, pencatatan hasil, validasi backup).
- `npm run test:watch` berguna saat mengedit; tekan `Q` untuk keluar.

## Build produksi

```powershell
npm run build
```

Hasilnya berada di folder `dist/`:

- `index.html`, `manifest.webmanifest`, `favicon.svg`
- `assets/` berisi CSS dan JavaScript yang sudah di-minify
- `icons/` berisi ikon PWA (192 px, 512 px, maskable)
- `sw.js` dan `workbox-*.js` dari `vite-plugin-pwa`

Build juga menjalankan type-check terlebih dahulu. Bila build gagal, perbaiki error TypeScript yang ditampilkan sebelum mencoba lagi.

Ikon dapat dibuat ulang secara deterministik dengan:

```powershell
npm run icons
```

## Menyajikan build produksi

```powershell
npm run preview
```

- Alamat default: **http://localhost:4173**
- Port lain: `npm run preview -- --port 4175`
- Akses LAN: `npm run preview -- --host 0.0.0.0` (port LAN bukan secure context untuk service worker; pakai HTTPS untuk pengujian PWA sebenarnya)

Gunakan `preview` untuk menguji install PWA, offline, dan perilaku produksi sebelum deploy.

## Deploy ke hosting statis

Aplikasi ini sepenuhnya statis dan memakai **hash router** (`#/home`, `#/game`, dll.), sehingga:

- Tidak perlu rewrite URL atau konfigurasi SPA fallback.
- Bisa ditempatkan di subfolder, misalnya `https://contoh.id/mahjong/`.
- Wajib memakai **HTTPS** agar service worker dan tombol Install PWA tersedia.
- Semua data tetap tersimpan lokal di IndexedDB perangkat pengguna; tidak ada server aplikasi.

Langkah umum:

1. Jalankan `npm run build`.
2. Unggah seluruh isi folder `dist/` ke hosting statis (GitHub Pages, Netlify, Vercel, atau server statis internal).
3. Pastikan respons `manifest.webmanifest`, `sw.js`, dan folder `icons/` dapat diakses publik.
4. Buka alamat HTTPS di Chrome/Edge dan pasang PWA melalui menu browser.

## Menguji mode offline

1. Buka build produksi lewat `npm run preview` atau hosting HTTPS.
2. Tunggu hingga service worker aktif dan halaman berhasil dimuat satu kali.
3. Pasang PWA (opsional, tetapi disarankan).
4. Matikan jaringan/Internet, lalu tutup dan buka kembali aplikasi.
5. Pastikan halaman, papan, progres, dan pengaturan tetap tersedia.

Service worker melakukan precache terhadap aset inti. Data progres berada di IndexedDB, jadi tidak ikut terhapus ketika jaringan mati. Bila data sengaja dihapus lewat menu browser, gunakan backup JSON dari halaman **Pengaturan** untuk memulihkannya.

## Ringkasan script

| Script | Fungsi |
| --- | --- |
| `npm run dev` | Server pengembangan Vite |
| `npm run typecheck` | Pemeriksaan tipe TypeScript |
| `npm run test` | Menjalankan Vitest sekali jalan |
| `npm run test:watch` | Vitest mode watch |
| `npm run build` | Type-check + build produksi + service worker |
| `npm run preview` | Menyajikan `dist/` untuk uji produksi |
| `npm run icons` | Membuat ulang ikon PWA |

## Masalah umum

| Gejala | Solusi |
| --- | --- |
| `crypto.hash is not a function` | Node terlalu lama untuk Vite 8. Pakai Node 24 LTS. |
| Test gagal tetapi dev normal | Vitest 5 butuh Node `^22.12.0`/`^24`/`>=26`. Upgrade Node lalu jalankan `npm install` ulang. |
| `EADDRINUSE` | Port bentrok. Tambahkan `-- --port 5174` (dev) atau `-- --port 4175` (preview). |
| Tombol Install tidak muncul | Pastikan memakai build produksi/preview dan HTTPS atau localhost; service worker tidak aktif di `dev`. |
| Aplikasi menampilkan aset lama | Lakukan hard reload, lalu di DevTools → Application → Storage → Clear storage. |
