import { useRef, useState, type ReactNode } from 'react'
import { TopBar } from '../components/TopBar'
import { Modal } from '../components/Modal'
import { useGameData } from '../hooks/useGameData'
import { audioService } from '../services/audio'
import { exportData, importData, resetData, validateBackup, type Settings as AppSettings } from '../services/storage'

interface SettingsProps {
  navigate: (route: string) => void
}

function SettingRow({ label, description, children }: { label: string; description?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 py-4 last:border-0">
      <div className="max-w-md">
        <p className="font-bold">{label}</p>
        {description && <p className="text-xs text-[var(--text-soft)]">{description}</p>}
      </div>
      {children}
    </div>
  )
}

function Select<K extends keyof AppSettings>({
  field, value, options, onChange
}: {
  field: K
  value: AppSettings[K]
  options: ReadonlyArray<{ value: AppSettings[K]; label: string }>
  onChange: (field: K, value: AppSettings[K]) => void
}) {
  return (
    <select
      value={String(value)}
      onChange={(event) => onChange(field, event.target.value as AppSettings[K])}
      className="min-h-11 rounded-xl border border-white/10 bg-black/30 px-3 text-sm text-[var(--text)]"
      aria-label={field}
    >
      {options.map((option) => <option key={String(option.value)} value={String(option.value)}>{option.label}</option>)}
    </select>
  )
}

export default function Settings({ navigate }: SettingsProps) {
  const { data, update, replace } = useGameData()
  const [confirmReset, setConfirmReset] = useState(false)
  const [message, setMessage] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const settings = data.settings

  const set = <K extends keyof AppSettings>(field: K, value: AppSettings[K]) => {
    update((previous) => ({ ...previous, settings: { ...previous.settings, [field]: value } }))
    if (field === 'sfxEnabled') audioService.setSfxEnabled(value as boolean)
    if (field === 'musicEnabled') {
      audioService.setMusicEnabled(value as boolean)
      if (value) { audioService.unlock(); audioService.startMusic() }
      else audioService.stopMusic()
    }
    if (field === 'volume') audioService.setVolume(value as number)
  }

  const handleExport = async () => {
    const json = await exportData()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `mahjong-pro-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    setMessage('Backup berhasil diekspor ke file JSON.')
  }

  const handleImport = async (file: File) => {
    const text = await file.text()
    const validation = validateBackup(text)
    if (!validation.valid) {
      setMessage(`Import gagal: ${validation.message}`)
      return
    }
    try {
      await replace(await importData(text))
      setMessage('Backup berhasil dipulihkan.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Gagal memulihkan backup.')
    }
  }

  const handleReset = async () => {
    setConfirmReset(false)
    await replace(await resetData())
    setMessage('Semua data berhasil direset ke kondisi awal.')
  }

  return (
    <div className="mx-auto max-w-4xl px-4 pb-12 pt-6 sm:px-6">
      <TopBar title="Pengaturan" subtitle="Sesuaikan tampilan, audio, aksesibilitas, dan data penyimpanan." onBack={() => navigate('home')} />

      {message && <div className="panel-soft mb-4 p-3 text-sm font-bold text-[var(--accent)]" role="status">{message}</div>}

      <section className="panel p-5 sm:p-6">
        <h2 className="mb-2 text-lg font-black">Tampilan</h2>
        <SettingRow label="Mode warna" description="Pilih tema terang, gelap, atau mengikuti sistem.">
          <Select field="theme" value={settings.theme} onChange={set} options={[
            { value: 'dark', label: 'Gelap' }, { value: 'light', label: 'Terang' }, { value: 'system', label: 'Ikuti sistem' }
          ]} />
        </SettingRow>
        <SettingRow label="Background" description="Empat pilihan latar yang tetap ringan.">
          <Select field="background" value={settings.background} onChange={set} options={[
            { value: 'aurora', label: 'Aurora' }, { value: 'jade', label: 'Jade' },
            { value: 'midnight', label: 'Midnight' }, { value: 'sunset', label: 'Sunset' }
          ]} />
        </SettingRow>
        <SettingRow label="Tema ubin" description="Tiga desain ubin vektor yang berbeda.">
          <Select field="tileTheme" value={settings.tileTheme} onChange={set} options={[
            { value: 'ivory', label: 'Gading Klasik' }, { value: 'jade', label: 'Jade Hijau' }, { value: 'neon', label: 'Neon Malam' }
          ]} />
        </SettingRow>
        <SettingRow label="Kecepatan animasi" description="Bisa dimatikan untuk perangkat lambat atau prefers-reduced-motion.">
          <Select field="animationSpeed" value={settings.animationSpeed} onChange={set} options={[
            { value: 'off', label: 'Matikan' }, { value: 'cepat', label: 'Cepat' },
            { value: 'normal', label: 'Normal' }, { value: 'lambat', label: 'Lambat' }
          ]} />
        </SettingRow>
        <SettingRow label="Ukuran ubin" description="Perbesar untuk layar sentuh dan Interactive Flat Panel.">
          <Select field="tileSize" value={settings.tileSize} onChange={set} options={[
            { value: 'normal', label: 'Normal' }, { value: 'besar', label: 'Besar' }, { value: 'sangat-besar', label: 'Sangat besar' }
          ]} />
        </SettingRow>
      </section>

      <section className="panel mt-5 p-5 sm:p-6">
        <h2 className="mb-2 text-lg font-black">Audio</h2>
        <SettingRow label="Efek suara" description="Klik ubin, pasangan cocok, kemenangan, dan pencapaian.">
          <input type="checkbox" checked={settings.sfxEnabled} onChange={(event) => set('sfxEnabled', event.target.checked)} className="h-6 w-6 accent-[var(--accent)]" />
        </SettingRow>
        <SettingRow label="Musik latar" description="Musik ambient sintesis, dapat dimatikan kapan saja.">
          <input type="checkbox" checked={settings.musicEnabled} onChange={(event) => set('musicEnabled', event.target.checked)} className="h-6 w-6 accent-[var(--accent)]" />
        </SettingRow>
        <SettingRow label="Volume" description={`${Math.round(settings.volume * 100)}%`}>
          <input type="range" min="0" max="1" step="0.05" value={settings.volume} onChange={(event) => set('volume', Number(event.target.value))} className="w-48 accent-[var(--accent)]" />
        </SettingRow>
      </section>

      <section className="panel mt-5 p-5 sm:p-6">
        <h2 className="mb-2 text-lg font-black">Aksesibilitas & Bantuan</h2>
        <SettingRow label="Mode ramah buta warna" description="Status ubin diberi simbol dan garis tambahan, bukan hanya warna.">
          <input type="checkbox" checked={settings.colorblind} onChange={(event) => set('colorblind', event.target.checked)} className="h-6 w-6 accent-[var(--accent)]" />
        </SettingRow>
        <SettingRow label="Petunjuk keyboard" description="Tombol panah untuk berpindah ubin bebas, H untuk hint, R untuk shuffle, Ctrl+Z untuk undo.">
          <input type="checkbox" checked={settings.keyboardHints} onChange={(event) => set('keyboardHints', event.target.checked)} className="h-6 w-6 accent-[var(--accent)]" />
        </SettingRow>
        <SettingRow label="Tingkat bantuan strategi" description="Basic, Smart, atau Expert (heuristik lokal, bukan jaminan optimal).">
          <Select field="hintTier" value={settings.hintTier} onChange={set} options={[
            { value: 'basic', label: 'Basic Hint' }, { value: 'smart', label: 'Smart Hint' }, { value: 'expert', label: 'Expert Strategy' }
          ]} />
        </SettingRow>
        <SettingRow label="Multiplayer: mode waktu" description="Batasi setiap pertandingan multiplayer lokal menjadi 3 menit.">
          <input type="checkbox" checked={settings.multiplayerTimeAttack} onChange={(event) => set('multiplayerTimeAttack', event.target.checked)} className="h-6 w-6 accent-[var(--accent)]" />
        </SettingRow>
      </section>

      <section className="panel mt-5 p-5 sm:p-6">
        <h2 className="mb-2 text-lg font-black">Data & Backup</h2>
        <p className="text-sm text-[var(--text-soft)]">
          Progres, statistik, pengaturan, riwayat, dan game yang belum selesai disimpan di IndexedDB perangkat ini.
          aplikasi tetap berfungsi tanpa internet setelah dipasang sebagai PWA.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" onClick={() => void handleExport()}>⬇ Export JSON</button>
          <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}>⬆ Import JSON</button>
          <button type="button" className="btn btn-ghost text-red-400" onClick={() => setConfirmReset(true)}>🗑 Reset Data</button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void handleImport(file)
              event.target.value = ''
            }}
          />
        </div>
      </section>

      <Modal
        open={confirmReset}
        title="Reset semua data?"
        onClose={() => setConfirmReset(false)}
        actions={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmReset(false)}>Batal</button>
            <button type="button" className="btn btn-primary" onClick={() => void handleReset()}>Ya, Reset Semua</button>
          </>
        }
      >
        Tindakan ini menghapus progres level, statistik, achievement, riwayat, pengaturan, dan permainan yang sedang berjalan. Sebaiknya export backup terlebih dahulu.
      </Modal>
    </div>
  )
}
