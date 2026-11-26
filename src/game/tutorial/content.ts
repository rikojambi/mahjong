/** Materi CARA BERMAIN: sepuluh langkah pendek yang bisa dipraktikkan langsung. */

export type TutorialVisual =
  | 'intro'
  | 'tiles'
  | 'select'
  | 'match'
  | 'free'
  | 'hint'
  | 'shuffle'
  | 'strategy'
  | 'score'
  | 'mistakes'

export interface TutorialStep {
  id: string
  title: string
  subtitle: string
  explanation: string[]
  visual: TutorialVisual
  demoPair?: boolean
  tip: string
}

export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  {
    id: 'pengenalan-mahjong',
    title: 'Pengenalan Mahjong',
    subtitle: 'Kenalan dulu sebelum memainkan papannya.',
    explanation: [
      'Mahjong Solitaire dimainkan dengan cara mencari dua ubin yang gambarnya sama persis, lalu mengambil keduanya.',
      'Tujuannya mengosongkan seluruh papan. Setiap pasangan yang diambil bisa membuka ubin lain yang sebelumnya tertutup.',
      'Di tutorial ini kamu akan belajar satu per satu sambil mencoba langsung pada papan mini. Tidak perlu hafal aturan sekaligus.'
    ],
    visual: 'intro',
    tip: 'Anggap saja seperti mencari pasangan kartu yang sama, tetapi beberapa kartunya masih tertutup.'
  },
  {
    id: 'jenis-ubin',
    title: 'Jenis-jenis Ubin',
    subtitle: 'Tujuh kelompok simbol yang sering muncul.',
    explanation: [
      'Ubin dikelompokkan menjadi bambu, lingkaran, karakter, angin, naga, bunga, dan musim.',
      'Angka di ubin membantu membedakan jenis yang mirip, misalnya Bambu Satu berbeda dengan Bambu Dua.',
      'Yang paling penting bukan nama kelompoknya, melainkan gambar dan angka yang benar-benar identik.'
    ],
    visual: 'tiles',
    tip: 'Kalau ragu, bandingkan dua ubin secara pelan-pelan: bentuknya sama atau tidak, angkanya sama atau tidak.'
  },
  {
    id: 'cara-memilih',
    title: 'Cara Memilih Ubin',
    subtitle: 'Satu ketukan untuk mengangkat ubin.',
    explanation: [
      'Ketuk sebuah ubin yang bebas untuk memilihnya. Ubin yang dipilih akan menyala dengan pinggiran warna teal.',
      'Ketuk ubin yang sama lagi untuk membatalkan pilihan, atau ketuk ubin lain untuk memindahkan pilihan.',
      'Kamu juga bisa memakai tombol Pilih pada papan mini di samping untuk memilih ubin bebas secara otomatis.'
    ],
    visual: 'select',
    demoPair: true,
    tip: 'Satu ubin saja belum diambil. Pilihan baru jadi langkah setelah pasangannya ikut dipilih.'
  },
  {
    id: 'cara-mencocokkan',
    title: 'Cara Mencocokkan',
    subtitle: 'Dua ubin identik harus bebas dulu.',
    explanation: [
      'Pilih ubin pertama, lalu pilih ubin kedua yang gambar dan angkanya persis sama.',
      'Jika keduanya bebas, engine akan langsung mengambil pasangan itu dan menambah skor. Kalau berbeda, pilihan berpindah ke ubin kedua.',
      'Tombol Cocokkan pada demo otomatis mencari pasangan yang tersedia, jadi kamu bisa melihat pesan dari engine setelah langkah berhasil.'
    ],
    visual: 'match',
    demoPair: true,
    tip: 'Pasangan yang benar selalu punya dua syarat: identik dan bebas. Salah satu saja tidak cukup.'
  },
  {
    id: 'ubin-bebas-terkunci',
    title: 'Ubin Bebas vs Terkunci',
    subtitle: 'Tidak semua ubin bisa diambil sekarang.',
    explanation: [
      'Sebuah ubin bebas jika tidak ada ubin di atasnya dan minimal satu sisi, kiri atau kanan, tidak terhalang.',
      'Ubin yang tertutup ubin lain disebut terkunci. Ketuk ubin terkunci akan memunculkan alasan, misalnya “masih tertutup ubin di atasnya”.',
      'Pada demo ini, dua ubin di bawah sengaja dikunci. Ambil pasangan yang bebas lebih dulu untuk membukanya.'
    ],
    visual: 'free',
    demoPair: true,
    tip: 'Jangan memaksa mengambil ubin terkunci. Bersihkan ubin di sekitarnya supaya terbuka dengan sendirinya.'
  },
  {
    id: 'tombol-bantuan',
    title: 'Tombol Bantuan',
    subtitle: 'Petunjuk saat kamu buntu.',
    explanation: [
      'Tombol Bantuan akan menyorot satu pasangan yang bisa diambil sekarang dan menjelaskan alasannya.',
      'Bantuan dibatasi jumlahnya, jadi pakailah saat benar-benar perlu. Pesan di bawah papan berasal langsung dari engine.',
      'Ada tiga tingkat: Dasar menunjukkan pasangan pertama, Pintar memilih langkah dengan lebih banyak pilihan berikutnya, Ahli melihat dua langkah ke depan secara heuristik.'
    ],
    visual: 'hint',
    demoPair: true,
    tip: 'Saran Ahli tetap berupa perkiraan lokal, bukan jaminan langkah paling optimal.'
  },
  {
    id: 'mengacak-ulang',
    title: 'Mengacak Ulang Papan',
    subtitle: 'Jalan keluar saat tidak ada pasangan.',
    explanation: [
      'Jika tidak ada dua ubin bebas yang sama, papan disebut buntu. Tombol Acak Ulang akan menyusun ulang ubin yang masih ada.',
      'Pengacakan dijaga tetap aman: pasangan tetap identik dan papan tetap bisa diselesaikan.',
      'Kesempatan acak ulang juga terbatas. Perhatikan angka sisa di tombol sebelum memakainya.'
    ],
    visual: 'shuffle',
    demoPair: true,
    tip: 'Acak ulang bukan tombol berpikir ulang. Pakai setelah memastikan memang tidak ada pasangan bebas.'
  },
  {
    id: 'strategi-menyelesaikan',
    title: 'Strategi Menyelesaikan',
    subtitle: 'Bekerja dari luar dan atas dulu.',
    explanation: [
      'Mulailah dari ubin yang mudah terlihat, terutama di tepi luar dan lapisan atas, supaya banyak ubin baru terbuka.',
      'Sebelum mengambil pasangan, lihat apakah langkah itu akan membuka ubin yang bisa segera dipasangkan lagi.',
      'Kalau ada beberapa pasangan, pilih yang memberi lebih banyak pilihan berikutnya. Ini disebut berpikir satu atau dua langkah ke depan.'
    ],
    visual: 'strategy',
    demoPair: true,
    tip: 'Rencanakan ruang gerak, bukan hanya mengejar pasangan yang pertama terlihat.'
  },
  {
    id: 'skor-tinggi',
    title: 'Skor Tinggi',
    subtitle: 'Kecepatan, combo, dan efisiensi.',
    explanation: [
      'Setiap pasangan memberi poin dasar. Combo naik bila pasangan berikutnya diambil dalam waktu singkat, sehingga poinnya lebih besar.',
      'Kesulitan level juga menambah poin dasar. Menyelesaikan papan memberi bonus, terutama bila langkahnya sedikit dan waktunya masih tersisa.',
      'Bintang dihitung dari bantuan yang dipakai, ketepatan waktu, dan jumlah langkah. Main tanpa bantuan dengan langkah hemat biasanya mendapat bintang terbanyak.'
    ],
    visual: 'score',
    tip: 'Kejar pasangan yang jelas dulu agar combo tidak terputus, lalu rapikan sisa papan.'
  },
  {
    id: 'kesalahan-umum',
    title: 'Kesalahan Umum',
    subtitle: 'Kenali jebakan yang sering terjadi.',
    explanation: [
      'Kesalahan paling sering adalah memasangkan ubin yang hanya mirip, misalnya angka berbeda atau arah angin berbeda.',
      'Kesalahan berikutnya adalah memakai bantuan atau acak ulang terlalu cepat, sehingga kesempatan habis saat benar-benar dibutuhkan.',
      'Terakhir, jangan mengabaikan ubin terkunci di tengah papan. Buka aksesnya dari sisi yang kosong supaya pilihanmu tidak menyempit.'
    ],
    visual: 'mistakes',
    tip: 'Sebelum menekan tombol, tanya: “Apakah dua ubin ini benar-benar sama dan bebas?”'
  }
]
