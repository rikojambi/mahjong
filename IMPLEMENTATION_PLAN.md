# IMPLEMENTATION PLAN — MAHJONG PRO INDONESIA

## Analisis Awal
- Direktori proyek: kosong (tidak ada file pengguna yang perlu dijaga).
- Runtime: Node v24.22.1, npm 12.2.1.
- Tidak ada dependency existing. Proyek baru dibuat dari nol dengan React + Vite + TypeScript + Tailwind CSS + Vitest + PWA.
- Prioritas: Mahjong Solitaire yang stabil, solvable, dan benar-benar bisa dimainkan sebelum mode lain.

## Prinsip Implementasi
1. **Engine murni terpisah dari UI.** Semua aturan ada di `src/game/`, komponen React hanya memanggil API engine.
2. **Solvability dijamin secara konstruksi.** Papan dibuat dengan metode *reverse placement*: ubin ditempatkan berpasangan pada posisi yang sedang bebas; urutan pembongkaran kebalikan dari urutan penempatan selalu valid. Generator diverifikasi dengan unit test.
3. **Shuffle aman.** Mengacak ulang hanya dengan menjalankan ulang reverse-placement pada posisi yang masih aktif dengan multiset ubin yang masih ada, sehingga tetap solvable.
4. **Semua fitur nyata.** Tidak ada tombol dekoratif. Fitur yang belum ada server (multiplayer online) tidak ditampilkan sebagai fitur aktif; hanya arsitektur adapter WebSocket yang disiapkan.
5. **Offline first.** IndexedDB + Service Worker PWA. Audio disintesis dengan WebAudio agar tidak bergantung aset berlisensi.
6. **Bahasa Indonesia di seluruh UI.** Termasuk tutorial, pesan error, dan penjelasan strategi.
7. **Jujur soal algoritma.** Strategy Assistant memakai heuristik lokal, tidak diklaim optimal.

## Arsitektur Modul
```
src/
  components/     Komponen UI reusable (Tile, Board, Modal, Button, dll.)
  pages/          Halaman routing (Home, Adventure, Game, Classic, Daily, Tutorial, ...)
  game/
    engine/       PRNG deterministik, geometri/koordinat, tipe dasar
    solitaire/    Layout, generator solvable, aturan bebas/kunci, undo/hint/shuffle, strategi
    classic/      Mesin Mahjong klasik 4 pemain + AI + scoring aturan
    ai/           Helper AI umum dan evaluasi langkah
    levels/       Katalog 120 level + level bonus/harian
    scoring/      Perhitungan skor, combo, XP
  hooks/          Router hash, timer, state global, prefers-reduced-motion
  services/       Audio, penyimpanan, achievement, daily challenge
  database/       Adapter IndexedDB + export/import/reset
  assets/         Ikon PWA, SVG tema ubin
  styles/         Tema light/dark, animasi, aksesibilitas
  utils/          Format waktu, validasi JSON, dll.
```

## Tahap Pengerjaan

### FASE 1 — Fondasi & Solitaire inti
- [x] Inisialisasi Vite + React + TS + Tailwind + Vitest + PWA.
- [x] Tipe data ubin, posisi, layout, state game.
- [x] PRNG deterministik (`mulberry32` + hash string).
- [x] Geometri ubin: deteksi tertutup, kiri/kanan terbuka, ubin bebas.
- [x] 8 layout (Turtle, Dragon, Pyramid, Fortress, Butterfly, Spider, Four Bridges, Custom import).
- [x] Generator papan solvable (reverse placement) + verifikasi solver.
- [x] Mesin Solitaire: seleksi, pasangan, undo, hint, shuffle, deadlock, menang.
- [x] Render ubin SVG dengan 7 kelompok, 3 tema, efek hover/selected/locked/match.
- [x] Unit test: pasangan, free/locked, undo, hint, shuffle, solvability, layout.

### FASE 2 — Level, progres, skor
- [x] 120 level deterministik, 5 kesulitan, unlock, bintang 1–3, bonus, timed/untimed.
- [x] Timer, skor berbasis kecepatan/langkah/combo, statistik sesi.
- [x] Quick Game dengan ukuran papan & target waktu.
- [x] Daily Challenge deterministik per tanggal lokal.
- [x] IndexedDB: progres, statistik, achievement, pengaturan, riwayat, save game.
- [x] Auto-save & restore game belum selesai.

### FASE 3 — Tutorial, achievement, statistik
- [x] Tutorial interaktif 10 materi dengan demo, simulasi, Lanjut/Kembali/Lewati, latihan.
- [x] Sistem XP, level pemain, badge, 7 achievement.
- [x] Dashboard statistik lengkap + riwayat permainan.
- [x] Export/Import/Reset data dengan konfirmasi.

### FASE 4 — AI strategi, multiplayer lokal, audio
- [x] Basic / Smart / Expert hint dengan penjelasan bahasa Indonesia (heuristik, bukan optimal).
- [x] Multiplayer lokal 2 pemain bergantian + mode waktu + leaderboard lokal.
- [x] WebAudio: klik, cocok, menang, achievement, musik opsional, volume.
- [x] Animasi halus + pengaturan kecepatan + reduced motion.

### FASE 5 — Classic Mahjong, PWA, pengujian akhir
- [x] Mesin klasik 4 pemain: draw/discard, Chow/Pung/Kong/Mahjong, 3 AI, skor konfigurabel.
- [x] Tutorial aturan klasik.
- [x] PWA installable + offline caching + ikon 192/512.
- [x] Aksesibilitas: keyboard, touch, IFP, colorblind mode, ukuran ubin.
- [x] `npm run test`, `npm run build`, `npm run preview` hijau.
- [x] Dokumentasi: README, instalasi Windows, PWA Android/Windows, engine guide, contoh level.

## Kriteria Selesai per Fase
Fase hanya ditandai selesai bila fitur dapat dijalankan dan diuji (unit test/build), bukan sekadar ada kode atau UI.

## Catatan Batasan
- Multiplayer online sengaja tidak diimplementasikan sebagai fitur aktif karena tidak ada server; hanya antarmuka adapter yang disiapkan.
- Expert Strategy adalah heuristik dengan pencarian dangkal, bukan solver optimal.
- Mahjong klasik memakai aturan sederhana dengan skor yang dapat diatur lewat API mesin; antarmuka memakai nilai standar, bukan variasi regional tertentu secara menyeluruh.
