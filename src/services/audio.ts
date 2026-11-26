export type SoundName = 'click' | 'match' | 'win' | 'achievement' | 'invalid' | 'combo'

interface AudioSettings {
  sfxEnabled: boolean
  musicEnabled: boolean
  volume: number
}

type Waveform = 'sine' | 'triangle' | 'square' | 'sawtooth'

interface ToneOptions {
  startTime: number
  duration: number
  frequency: number
  endFrequency?: number
  type?: Waveform
  peak?: number
  attack?: number
}

interface MusicNodes {
  gain: GainNode
  oscillators: OscillatorNode[]
  nodes: AudioNode[]
}

const STORAGE_KEY = 'mahjong-audio-settings'

const DEFAULT_SETTINGS: AudioSettings = {
  sfxEnabled: true,
  musicEnabled: true,
  volume: 0.7
}

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

function readVolume(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(1, Math.max(0, value))
}

function loadSettings(): AudioSettings {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_SETTINGS }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return { ...DEFAULT_SETTINGS }
    const stored = parsed as Partial<Record<keyof AudioSettings, unknown>>
    return {
      sfxEnabled: readBoolean(stored.sfxEnabled, DEFAULT_SETTINGS.sfxEnabled),
      musicEnabled: readBoolean(stored.musicEnabled, DEFAULT_SETTINGS.musicEnabled),
      volume: readVolume(stored.volume, DEFAULT_SETTINGS.volume)
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

/**
 * Sintesis suara memakai WebAudio sehingga tidak ada aset audio eksternal.
 * Semua metode aman dipanggil sebelum interaksi pengguna atau di lingkungan SSR/Node.
 */
export class AudioService {
  private readonly state: AudioSettings
  private context: AudioContext | null = null
  private masterGain: GainNode | null = null
  private music: MusicNodes | null = null
  private musicRequested = false

  constructor() {
    this.state = loadSettings()
  }

  get settings(): Readonly<AudioSettings> {
    return { ...this.state }
  }

  /** Panggil dari handler interaksi pengguna untuk membuat/melanjutkan AudioContext. */
  unlock(): void {
    const context = this.ensureContext()
    if (!context) return
    this.resume(context)
    if (this.musicRequested && this.state.musicEnabled && !this.music && this.masterGain) {
      this.music = this.createMusic(context, this.masterGain)
    }
  }

  /** Memainkan efek suara yang disintesis. Tidak melakukan apa pun bila SFX mati. */
  play(name: SoundName): void {
    if (!this.state.sfxEnabled) return
    const context = this.ensureContext()
    if (!context || !this.masterGain || context.state === 'closed') return
    this.resume(context)

    const now = context.currentTime + 0.01
    const output = this.masterGain

    switch (name) {
      case 'click':
        // Klik pendek, nada turun tajam.
        this.tone(context, output, {
          startTime: now,
          duration: 0.07,
          frequency: 880,
          endFrequency: 620,
          type: 'triangle',
          peak: 0.16,
          attack: 0.004
        })
        break
      case 'match':
        // Dua nada naik (C5 -> G5) untuk konfirmasi pasangan.
        this.tone(context, output, {
          startTime: now,
          duration: 0.12,
          frequency: 523.25,
          type: 'sine',
          peak: 0.2
        })
        this.tone(context, output, {
          startTime: now + 0.09,
          duration: 0.16,
          frequency: 783.99,
          type: 'sine',
          peak: 0.18
        })
        break
      case 'win':
        // Arpeggio naik empat nada, lebih panjang dan cerah.
        for (const [index, frequency] of [523.25, 659.25, 783.99, 1046.5].entries()) {
          this.tone(context, output, {
            startTime: now + index * 0.12,
            duration: 0.22,
            frequency,
            type: index === 3 ? 'triangle' : 'sine',
            peak: 0.2,
            attack: 0.012
          })
        }
        break
      case 'achievement':
        // Dua nada lonceng dengan ekor panjang, berbeda dari 'win'.
        this.tone(context, output, {
          startTime: now,
          duration: 0.48,
          frequency: 1046.5,
          type: 'sine',
          peak: 0.18,
          attack: 0.006
        })
        this.tone(context, output, {
          startTime: now + 0.04,
          duration: 0.52,
          frequency: 1568,
          type: 'triangle',
          peak: 0.09,
          attack: 0.006
        })
        break
      case 'invalid':
        // Turun dan sedikit kasar, jelas terdengar sebagai kesalahan.
        this.tone(context, output, {
          startTime: now,
          duration: 0.24,
          frequency: 240,
          endFrequency: 140,
          type: 'sawtooth',
          peak: 0.12,
          attack: 0.01
        })
        break
      case 'combo':
        // Rangkaian cepat berurutan untuk kombo.
        for (const [index, frequency] of [440, 554.37, 659.25, 880].entries()) {
          this.tone(context, output, {
            startTime: now + index * 0.065,
            duration: 0.09,
            frequency,
            type: 'square',
            peak: 0.09,
            attack: 0.003
          })
        }
        break
      default:
        break
    }
  }

  setSfxEnabled(enabled: boolean): void {
    this.state.sfxEnabled = Boolean(enabled)
    this.persist()
  }

  setMusicEnabled(enabled: boolean): void {
    this.state.musicEnabled = Boolean(enabled)
    if (this.state.musicEnabled) {
      if (this.musicRequested) this.startMusic()
    } else {
      this.teardownMusic()
    }
    this.persist()
  }

  setVolume(volume: number): void {
    this.state.volume = readVolume(volume, DEFAULT_SETTINGS.volume)
    if (this.context && this.masterGain && this.context.state !== 'closed') {
      const now = this.context.currentTime
      this.masterGain.gain.cancelScheduledValues(now)
      this.masterGain.gain.setTargetAtTime(this.state.volume, now, 0.02)
    }
    this.persist()
  }

  /** Menyalakan musik latar; aman dipanggil berulang dan sebelum unlock(). */
  startMusic(): void {
    this.musicRequested = true
    if (!this.state.musicEnabled) return
    const context = this.ensureContext()
    if (!context || !this.masterGain || context.state === 'closed') return
    this.resume(context)
    if (!this.music) this.music = this.createMusic(context, this.masterGain)
  }

  /** Mematikan musik sepenuhnya: gain diturunkan dan oscillator dihentikan. */
  stopMusic(): void {
    this.musicRequested = false
    this.teardownMusic()
  }

  private ensureContext(): AudioContext | null {
    if (this.context && this.context.state === 'closed') {
      this.context = null
      this.masterGain = null
      this.music = null
    }
    if (this.context) return this.context
    if (typeof window === 'undefined') return null

    const legacyWindow = window as Window & { webkitAudioContext?: typeof AudioContext }
    const ContextConstructor: typeof AudioContext | undefined =
      typeof AudioContext !== 'undefined' ? AudioContext : legacyWindow.webkitAudioContext
    if (!ContextConstructor) return null

    try {
      const context = new ContextConstructor()
      const master = context.createGain()
      master.gain.value = this.state.volume
      master.connect(context.destination)
      this.context = context
      this.masterGain = master
      return context
    } catch {
      return null
    }
  }

  private resume(context: AudioContext): void {
    try {
      if (context.state === 'suspended' && typeof context.resume === 'function') {
        void context.resume().catch(() => {
          // Autoplay bisa ditolak; pemanggilan berikutnya akan mencoba lagi.
        })
      }
    } catch {
      // Abaikan keadaan audio yang tidak mendukung resume.
    }
  }

  private tone(context: AudioContext, output: AudioNode, options: ToneOptions): void {
    const {
      startTime,
      duration,
      frequency,
      endFrequency = frequency,
      type = 'sine',
      peak = 0.18,
      attack = 0.008
    } = options

    try {
      const oscillator = context.createOscillator()
      const envelope = context.createGain()
      const safeDuration = Math.max(0.03, duration)
      const safeFrequency = Math.max(20, frequency)
      const safeEndFrequency = Math.max(20, endFrequency)
      const attackTime = Math.min(Math.max(0.001, attack), safeDuration * 0.4)
      const level = Math.max(0.0001, peak)

      oscillator.type = type
      oscillator.frequency.setValueAtTime(safeFrequency, startTime)
      if (safeEndFrequency !== safeFrequency) {
        oscillator.frequency.exponentialRampToValueAtTime(safeEndFrequency, startTime + safeDuration)
      }

      envelope.gain.setValueAtTime(0.0001, startTime)
      envelope.gain.linearRampToValueAtTime(level, startTime + attackTime)
      envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + safeDuration)

      oscillator.connect(envelope)
      envelope.connect(output)
      oscillator.start(startTime)
      oscillator.stop(startTime + safeDuration + 0.02)
      oscillator.onended = () => {
        try {
          oscillator.disconnect()
          envelope.disconnect()
        } catch {
          // Node sudah terputus.
        }
      }
    } catch {
      // Sintesis gagal (misalnya Context ditutup); jangan ganggu permainan.
    }
  }

  private createMusic(context: AudioContext, destination: AudioNode): MusicNodes {
    const filter = context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 420
    filter.Q.value = 0.7

    const gain = context.createGain()
    gain.gain.value = 0.045
    filter.connect(gain)
    gain.connect(destination)

    const mix = context.createGain()
    mix.gain.value = 0.6
    mix.connect(filter)

    const low = context.createOscillator()
    low.type = 'sine'
    low.frequency.value = 110
    low.connect(mix)
    low.start()

    const high = context.createOscillator()
    high.type = 'triangle'
    high.frequency.value = 164.81
    const highLevel = context.createGain()
    highLevel.gain.value = 0.28
    high.connect(highLevel)
    highLevel.connect(mix)
    high.start()

    // LFO berputar perlahan menyapu filter: ambien loop tanpa timer atau aset.
    const lfo = context.createOscillator()
    lfo.type = 'sine'
    lfo.frequency.value = 0.07
    const lfoDepth = context.createGain()
    lfoDepth.gain.value = 150
    lfo.connect(lfoDepth)
    lfoDepth.connect(filter.frequency)
    lfo.start()

    return {
      gain,
      oscillators: [low, high, lfo],
      nodes: [low, high, lfo, highLevel, lfoDepth, mix, filter, gain]
    }
  }

  private teardownMusic(): void {
    const music = this.music
    if (!music) return
    this.music = null

    const disconnectAll = (): void => {
      for (const node of music.nodes) {
        try {
          node.disconnect()
        } catch {
          // Sudah terputus.
        }
      }
    }

    try {
      const now = this.context && this.context.state !== 'closed' ? this.context.currentTime : 0
      music.gain.gain.cancelScheduledValues(now)
      music.gain.gain.setValueAtTime(music.gain.gain.value, now)
      music.gain.gain.linearRampToValueAtTime(0.0001, now + 0.12)
      for (const oscillator of music.oscillators) oscillator.stop(now + 0.14)
      const first = music.oscillators[0]
      if (first) first.onended = disconnectAll
      else disconnectAll()
    } catch {
      disconnectAll()
    }
  }

  private persist(): void {
    if (typeof localStorage === 'undefined') return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state))
    } catch {
      // Penyimpanan bisa penuh atau diblokir; pengaturan tetap berlaku di sesi ini.
    }
  }
}

export const audioService = new AudioService()
