# Panduan Instalasi di Windows 10 / Windows 11

Panduan ini untuk pengguna awam yang ingin menjalankan **Mahjong Pro Indonesia** di komputer Windows. Tidak perlu pengalaman coding; cukup ikuti langkah berurutan.

> Ringkasan: pasang Node.js LTS → buka folder proyek → `npm install` → `npm run dev` → buka `http://localhost:5173`.

---

## 1. Pasang Node.js LTS

Node.js adalah "mesin" yang menjalankan perintah `npm`. Proyek ini memakai Vite 8 dan Vitest 5, jadi disarankan **Node.js 24 LTS** (versi terbaru yang didukung).

1. Buka https://nodejs.org/
2. Unduh versi **LTS** (misalnya 24.x), lalu jalankan installer `.msi`.
3. Biarkan pilihan bawaan, termasuk **Add to PATH**.
4. Selesaikan instalasi, lalu **tutup dan buka kembali PowerShell** agar PATH diperbarui.
5. Cek di PowerShell:

```powershell
node -v
npm -v
```

Contoh hasil yang baik:

```text
v24.22.1
12.2.1
```

> Node 20.19+ bisa menjalankan Vite, tetapi `npm run test` (Vitest 5) membutuhkan Node `^22.12.0`, `^24.0.0`, atau `>=26.0.0`. Jika ragu, pakai Node 24 LTS.

---

## 2. Siapkan folder proyek

### Opsi A — Salin folder yang sudah ada

Jika Anda sudah menerima folder `open26g` (misalnya dari flashdisk atau zip):

1. Ekstrak/salin folder ke lokasi mudah, misalnya `C:\Users\NamaAnda\Documents\open26g`.
2. Pastikan di dalamnya ada `package.json`, `src\`, dan `index.html`.
3. Klik kanan folder tersebut → **Open in Terminal** (Windows 11) atau buka PowerShell lalu `cd` ke folder itu.

Contoh di PowerShell:

```powershell
cd "C:\Users\NamaAnda\Documents\open26g"
```

Untuk folder dengan spasi seperti di contoh ini, **tanda kutip wajib**.

### Opsi B — Clone dengan Git (opsional)

Git tidak wajib. Pasang hanya jika ingin mengambil/update kode dari repository.

1. Unduh Git dari https://git-scm.com/download/win lalu install dengan pilihan bawaan.
2. Buka PowerShell, lalu:

```powershell
cd "C:\Users\NamaAnda\Documents"
git clone <ALAMAT_REPOSITORY> open26g
cd open26g
```

Ganti `<ALAMAT_REPOSITORY>` dengan URL repository Anda. Jika tidak punya repository, gunakan Opsi A.

---

## 3. Pasang dependensi

Di dalam folder proyek, jalankan:

```powershell
npm install
```

Tunggu sampai selesai. Akan muncul folder `node_modules\`. Ini normal dan bisa berukuran ratusan MB.

Jika ada file `package-lock.json`, perintah berikut lebih ketat dan cocok untuk reproduksi identik:

```powershell
npm ci
```

---

## 4. Jalankan aplikasi (mode pengembangan)

```powershell
npm run dev
```

Buka browser lalu kunjungi:

```text
http://localhost:5173
```

Anda akan melihat beranda **Mahjong Pro Indonesia**.

- Tekan `Ctrl+C` di PowerShell untuk menghentikan server.
- Jika port 5173 dipakai aplikasi lain, Vite biasanya otomatis mencari port berikutnya. Perhatikan alamat yang ditampilkan di terminal.
- Untuk memaksa port tertentu:

```powershell
npm run dev -- --port 5174
```

> Mode `dev` sengaja **tidak mengaktifkan service worker PWA**. Untuk mencoba tombol Install, gunakan langkah build + preview di bawah.

---

## 5. Build produksi

```powershell
npm run build
```

Perintah ini melakukan type-check TypeScript lalu membuat folder `dist\`. Folder inilah yang berisi versi siap pakai, termasuk manifest dan service worker PWA.

Perintah lain yang berguna sebelum build:

```powershell
npm run typecheck
npm run test
```

Hasil `npm run test`: 51 test seharusnya lulus.

---

## 6. Preview hasil build

```powershell
npm run preview
```

Buka:

```text
http://localhost:4173
```

Ini adalah aplikasi produksi yang sama seperti setelah di-deploy. Di `http://localhost:4173`, browser menganggap alamat sebagai **secure context**, sehingga tombol **Install app** di Chrome/Edge bisa muncul.

Jika 4173 bentrok:

```powershell
npm run preview -- --port 4174
```

---

## 7. Memasang sebagai PWA dari Chrome / Edge

Lakukan ini **setelah** `npm run build` dan `npm run preview` (atau setelah aplikasi di-host di HTTPS).

### Microsoft Edge (Windows 10/11)

1. Buka `http://localhost:4173` di Edge.
2. Klik ikon **Install this site as an app** di kanan address bar (biasanya berbentuk monitor dengan panah).
   - Jika tidak muncul, klik **... (Settings and more)** → **Apps** → **Install this site as an app**.
3. Klik **Install**.
4. Aplikasi akan muncul di menu Start dan bisa di-pin ke taskbar.

### Google Chrome (Windows 10/11)

1. Buka `http://localhost:4173` di Chrome.
2. Klik menu **⋮** → **Cast, save, and share** → **Install page as app…**
   (pada versi lama: **More tools** → **Install Mahjong Pro Indonesia…**).
3. Klik **Install**.

Setelah terpasang, aplikasi terbuka dalam jendela sendiri tanpa address bar dan tetap bisa dipakai offline selama aset sudah tersimpan di cache.

> Ingat: `npm run dev` (`http://localhost:5173`) tidak mendaftarkan service worker, jadi tombol Install umumnya tidak muncul di sana.

Panduan PWA lebih lengkap: [`PWA-ANDROID-WINDOWS.md`](PWA-ANDROID-WINDOWS.md).

---

## 8. Troubleshooting

### Port sudah dipakai / `EADDRINUSE`

Cari proses yang memakai port 5173:

```powershell
netstat -ano | findstr :5173
```

Perhatikan angka PID di kolom terakhir, lalu hentikan bila memang proses lama Vite:

```powershell
Stop-Process -Id 12345
```

Ganti `12345` dengan PID asli. Atau cukup pakai port lain:

```powershell
npm run dev -- --port 5174
npm run preview -- --port 4174
```

### PowerShell menolak `npm` (execution policy)

Gejala:

```text
npm.ps1 cannot be loaded because running scripts is disabled on this system.
```

Solusi aman untuk akun Anda sendiri:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

Ketik `Y` bila diminta, lalu tutup/buka ulang PowerShell.

Alternatif tanpa mengubah kebijakan permanen:

```powershell
powershell -ExecutionPolicy Bypass -Command "npm install"
```

Atau gunakan versi `.cmd`:

```powershell
npm.cmd install
npm.cmd run dev
```

### Versi Node tidak sesuai

Cek ulang:

```powershell
node -v
npm -v
```

- Jika Node < 20.19 → Vite 8 bisa gagal.
- Jika Node bukan `^22.12.0`, `^24.0.0`, atau `>=26.0.0` → `npm run test` bisa gagal.

Pasang Node 24 LTS, restart terminal, lalu hapus `node_modules` dan jalankan ulang `npm ci`.

### `npm install` gagal karena jaringan / proxy

Coba:

```powershell
npm cache clean --force
npm install
```

Jika Anda memakai proxy kantor, konfigurasikan proxy npm sesuai kebijakan IT Anda, lalu ulangi.

### Aplikasi tidak terbuka dari komputer lain di jaringan

Secara bawaan Vite hanya mendengar di `localhost`. Untuk mengizinkan akses LAN:

```powershell
npm run dev -- --host 0.0.0.0
```

Cari IP komputer dengan:

```powershell
ipconfig
```

Lalu buka `http://<IPv4>:5173` dari perangkat lain. Pastikan Windows Firewall mengizinkan Node.js/Vite.

Catatan penting: **`http://<IP LAN>` bukan secure context**, jadi tidak bisa dipakai untuk memasang PWA. Untuk PWA di perangkat lain, host hasil `dist\` menggunakan **HTTPS** (lihat panduan Android). `localhost` di komputer yang sama tetap aman.

### Tombol Install tidak muncul

1. Pastikan sudah menjalankan `npm run build` lalu `npm run preview`.
2. Buka `http://localhost:4173`, bukan mode `dev`.
3. Tunggu beberapa detik sampai service worker aktif, lalu segarkan halaman sekali.
4. Periksa alamat: harus `localhost`, `127.0.0.1`, atau HTTPS.

### Progres hilang setelah membersihkan browser

Data tersimpan di IndexedDB. Sebelum menghapus data situs/cache, buka **Pengaturan → Export JSON** dan simpan backup. Pulihkan lewat **Import JSON**.

---

## Ringkasan perintah

```powershell
cd "C:\Users\NamaAnda\Documents\open26g"
npm install
npm run typecheck
npm run test
npm run dev
npm run build
npm run preview
```

Kembali ke [README utama](../README.md).
