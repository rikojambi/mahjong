# Memasang PWA Mahjong Pro Indonesia (Android & Windows)

PWA (Progressive Web App) membuat website terasa seperti aplikasi: punya ikon sendiri, jendela sendiri, dan bisa dibuka tanpa internet. Mahjong Pro Indonesia sudah dilengkapi manifest, ikon, dan service worker melalui `vite-plugin-pwa`.

> **Poin penting:** service worker hanya aktif pada hasil **build/preview** (`npm run build` + `npm run preview`), bukan pada `npm run dev`.

---

## 1. Syarat sebelum memasang

| Syarat | Penjelasan |
| --- | --- |
| Build produksi | Jalankan `npm run build`, lalu `npm run preview`, atau host folder `dist\` di layanan HTTPS |
| Alamat aman | **HTTPS** atau **localhost/127.0.0.1**. HTTP biasa (mis. `http://192.168.1.5:4173`) tidak memenuhi syarat service worker |
| Browser pendukung | Chrome/Android, Edge/Windows 10–11, atau Chrome/Windows 10–11 |
| Koneksi pertama | Aplikasi harus dibuka **online** minimal sekali agar aset masuk cache |
| PWA tidak aktif di `dev` | `http://localhost:5173` dari `npm run dev` sengaja tidak memakai service worker; pakai `http://localhost:4173` hasil preview |

Cek alamat di browser:

- Aman: `https://mahjong.example.com`, `http://localhost:4173`, `http://127.0.0.1:4173`
- Tidak aman untuk PWA: `http://192.168.x.x:4173`, `http://10.0.x.x:4173`

Jika ingin memasang dari **HP Android**, `localhost` di HP merujuk ke HP itu sendiri, bukan ke komputer Anda. Karena itu, salah satu cara yang benar adalah:

1. Build: `npm run build`
2. Upload isi folder `dist\` ke hosting/statik dengan **HTTPS**.
3. Buka URL HTTPS tersebut di HP Chrome, lalu instal.

Alternatif: jalankan tunnel HTTPS sementara ke `npm run preview` (‑‑host 0.0.0.0), lalu gunakan URL `https://...` yang diberikan tunnel di HP. Hindari membagikan URI tunnel jika tidak dipercaya.

---

## 2. Pasang di Android (Google Chrome)

1. Buka Chrome di Android.
2. Kunjungi URL **HTTPS** aplikasi (atau `http://localhost:<port>` jika server benar-benar berjalan di perangkat itu sendiri).
3. Tunggu sampai halaman beranda Mahjong Pro Indonesia tampil.
4. Ketuk menu **⋮** (kanan atas).
5. Pilih salah satu, tergantung versi Chrome:
   - **Install app**
   - **Add to Home screen**
   - **Install page as app…**
6. Konfirmasi dengan mengetuk **Install** / **Add**.
7. Ikon **Mahjong Pro** akan muncul di layar utama. Ketuk untuk membuka seperti aplikasi biasa.

### Jika menu Install tidak muncul

- Pastikan alamatnya HTTPS atau localhost, bukan `http://<IP LAN>`.
- Pastikan Anda membuka hasil build/preview, bukan `npm run dev`.
- Segarkan halaman, tunggu beberapa detik, lalu buka menu lagi.
- Perbarui Chrome melalui Play Store.
- Periksa bahwa ikon `manifest.webmanifest` dan service worker berhasil dimuat (umumnya otomatis bila build sukses).
- Cabut VPN/Private DNS yang memblokir cache atau script, lalu coba lagi.

---

## 3. Pasang di Windows 11 / Windows 10

### Microsoft Edge

1. Buka Edge, kunjungi `http://localhost:4173` (setelah `npm run preview`) atau URL HTTPS aplikasi.
2. Di ujung kanan address bar, klik ikon **Install this site as an app** (monitor dengan panah ke bawah).
3. Jika ikon tidak muncul: klik **… (Settings and more)** → **Apps** → **Install this site as an app**.
4. Klik **Install**.
5. Buka lewat **Start** → cari **Mahjong Pro Indonesia**. Klik kanan → **Pin to Start** / **Pin to taskbar** bila mau.

### Google Chrome

1. Buka Chrome, kunjungi alamat HTTPS/localhost yang sama.
2. Klik **⋮** → **Cast, save, and share** → **Install page as app…**
   - Pada Chrome versi lama: **More tools** → **Install Mahjong Pro Indonesia…**
3. Klik **Install**.
4. Aplikasi muncul di menu Start dan dapat di-pin ke taskbar.

Catatan: memasang PWA tidak menginstal ulang Node.js/Vite. PWA hanya "shortcut plus cache" ke alamat tersebut. Jika server preview dihentikan, PWA versi localhost mungkin tetap menampilkan halaman terakhir dari cache, tetapi fitur yang bergantung pada server tidak akan tersedia. Untuk pemakaian harian, sebaiknya host `dist\` secara permanen di HTTPS.

---

## 4. Cara pakai offline

1. Saat masih **online**, buka aplikasi sekali dan tunggu sampai beranda tampil. Service worker akan menyimpan HTML, JS, CSS, SVG, PNG, JSON, dan font ke cache browser.
2. Putuskan koneksi internet (atau matikan Wi‑Fi).
3. Buka ikon **Mahjong Pro** dari layar utama / Start menu.
4. Semua mode **lokal** tetap bisa dimainkan: Adventure, Quick Game, Tantangan Harian (berdasarkan tanggal perangkat), Multiplayer Lokal, Mahjong Klasik dengan AI lokal, Tutorial, Statistik, dan Pengaturan.
5. Progres baru tersimpan di perangkat walau tanpa internet.

Bila ada versi baru, aplikasi memakai pembaruan otomatis (`registerType: 'autoUpdate'`). Tutup dan buka ulang jendela aplikasi bila perubahan belum terlihat.

Yang **tidak** tersedia, baik online maupun offline: multiplayer online, akun, dan sinkronisasi antar-perangkat. Tidak ada server untuk fitur tersebut.

---

## 5. Data tersimpan di mana?

| Jenis data | Lokasi | Ikut terhapus saat cache dibersihkan? |
| --- | --- | --- |
| Aset aplikasi (HTML/JS/CSS/gambar) | Cache service worker browser | Ya |
| Pengaturan, progres level, statistik, achievement, riwayat, game yang belum selesai | **IndexedDB** dengan nama `mahjong-pro-indonesia` (fallback `localStorage` bila IndexedDB tidak tersedia) | **Ya, jika data situs dihapus** |
| Backup | File JSON yang Anda unduh manual | Tidak, tersimpan di penyimpanan perangkat |

IndexedDB **bersifat per perangkat dan per browser**. Progres di Chrome HP tidak otomatis muncul di Edge laptop, dan tidak pindah saat uninstall PWA kecuali Anda memakai backup JSON.

### Backup JSON (disarankan)

1. Buka aplikasi (online atau offline).
2. Masuk ke **#/settings** → bagian **Data & Backup**.
3. Klik **⬇ Export JSON**.
4. Simpan file `.json` di tempat aman (Google Drive, OneDrive, flashdisk, dll.).

### Pulihkan di perangkat lain

1. Salin file backup JSON ke perangkat tujuan.
2. Buka aplikasi di perangkat tujuan, masuk ke **Pengaturan**.
3. Klik **⬆ Import JSON**, pilih file tersebut.
4. Konfirmasi. Progres, pengaturan, dan game tersimpan akan ditimpa sesuai isi backup.

> Import akan mengganti data lokal saat ini. Export dulu data lama bila ingin menyimpannya.

---

## 6. Cara menghapus data / cache

### Android — Chrome (PWA terpasang)

**Hapus cache saja:**

1. Buka Chrome → **⋮** → **Settings** → **Privacy and security** → **Delete browsing data**.
2. Centang **Cached images and files**.
3. Pilih rentang waktu (mis. *All time*), lalu **Delete data**.

**Hapus data situs termasuk progres (IndexedDB):**

1. Buka Chrome → kunjungi URL aplikasi → ketuk **ⓘ (Info)** di sebelah address bar.
2. Pilih **Site settings** → **Storage** → **Delete data** / **Clear and reset**.
3. Atau: Chrome **Settings** → **Site settings** → cari alamat aplikasi → **Storage** → **Delete data**.

**Hapus PWA dari layar utama:**

- Tekan lama ikon aplikasi → **App info** → **Uninstall**, atau seret ikon ke area **Uninstall**.

### Windows 11 / 10 — Edge

**Hapus data situs tertentu:**

1. Buka Edge → **Settings** → **Cookies and site permissions** → **All sites**.
2. Cari `localhost` atau domain aplikasi Anda.
3. Klik panah untuk membuka → **Delete** (menghapus cookie dan data situs, termasuk IndexedDB).

**Hapus cache umum:**

- Tekan `Ctrl+Shift+Del` → pilih *All time* → centang **Cached images and files** dan/atau **Cookies and other site data** → **Delete now**.

**Uninstall PWA:**

- Klik kanan aplikasi di menu **Start** → **Uninstall**.

### Windows 11 / 10 — Chrome

1. Chrome → **⋮** → **Settings** → **Privacy and security** → **Delete browsing data**.
2. Pilih *All time*, centang **Cookies and other site data** serta **Cached images and files**, lalu **Delete data**.
3. Untuk situs tertentu: **Settings** → **Privacy and security** → **Third-party cookies** → **See all site data and permissions** → cari alamat aplikasi → hapus.
4. Uninstall: klik kanan di Start → **Uninstall**.

> **Peringatan:** menghapus data situs akan menghapus progres level, statistik, achievement, pengaturan, dan game yang belum selesai. Export JSON terlebih dahulu jika ingin menyimpannya.

---

## 7. Checklist cepat

```text
[ ] npm run build
[ ] npm run preview (atau host dist/ via HTTPS)
[ ] Buka https://... atau http://localhost:4173 di browser
[ ] Halaman beranda tampil online
[ ] Menu browser → Install app / Install this site as an app
[ ] Ikon muncul di layar utama / Start menu
[ ] Coba buka dalam keadaan offline
[ ] Sebelum hapus data: Pengaturan → Export JSON
```

Kembali ke [README utama](../README.md) atau [panduan instalasi Windows](INSTALL-WINDOWS.md).
