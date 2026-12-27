import { driven, fading, filter, hiss, level, ringOut, tone, type Hit } from './hit.ts'

export type Drum = 'kick' | 'snare' | 'clap' | 'rim' | 'tom' | 'hat' | 'open' | 'crash' | 'shaker'

type Drums = Record<Drum, (hit: Hit) => void>

const SOFT: Drums = {
  kick: kick({ from: 140, to: 44, drop: 0.12, ring: 0.32, level: 0.6 }),
  snare: snare({ tone: 185, body: 0.4, bright: 3000, ring: 0.16, level: 0.36 }),
  clap: noise('bandpass', 1700, 0.16, 0.42),
  rim(hit) {
    tone(hit, 'triangle', 1700, 0.05)
    tone(hit, 'sine', 480, 0.06)
    ringOut(hit, 0.57, 0.06)
  },
  tom(hit) {
    tone(hit, 'sine', 190, 0.35).frequency.exponentialRampToValueAtTime(80, hit.when + 0.3)
    ringOut(hit, 0.5, 0.34)
  },
  hat: noise('highpass', 8000, 0.05, 0.27),
  open: noise('highpass', 7500, 0.28, 0.15),
  crash: noise('highpass', 4200, 1.5, 0.13),
  shaker: noise('highpass', 6500, 0.1, 0.16),
}

/** The drums of each genre. What a kit doesn't change is the same as in the soft one. */
export const KITS = {
  soft: SOFT,
  /** From an old record: round and without much treble. */
  dusty: {
    ...SOFT,
    kick: kick({ from: 120, to: 50, drop: 0.09, ring: 0.3, level: 0.8 }),
    snare: snare({ tone: 200, body: 0.55, bright: 1900, ring: 0.2, level: 0.5 }),
    hat: noise('bandpass', 7200, 0.05, 0.45),
  },
  break: {
    ...SOFT,
    kick: kick({ from: 170, to: 56, drop: 0.07, ring: 0.22, level: 0.75, click: 0.3 }),
    snare: snare({ tone: 230, body: 0.6, bright: 2600, ring: 0.17, level: 0.55 }),
    hat: noise('highpass', 7200, 0.045, 0.3),
  },
  club: {
    ...SOFT,
    kick: kick({ from: 190, to: 48, drop: 0.08, ring: 0.36, level: 0.9, click: 0.2 }),
    clap: noise('bandpass', 1500, 0.2, 1.6),
    open: noise('highpass', 7800, 0.16, 0.22),
  },
  /** Drums from old records, cut out with a sampler and turned up. The crash is a record that is scratched. */
  sampler: {
    ...SOFT,
    kick: kick({ from: 180, to: 54, drop: 0.055, ring: 0.34, level: 0.78, click: 0.5, drive: 2.4 }),
    snare: crack({ skins: [196, 285], wires: 1500, bright: 3200, ring: 0.21, level: 0.6 }),
    clap: claps(1350, 0.17, 1.5),
    hat: noise('highpass', 7600, 0.05, 0.36),
    open: noise('highpass', 6800, 0.3, 0.2),
    crash: scratch,
  },
  /** The drum machine that trap is made with. */
  trap: {
    ...SOFT,
    kick: kick({ from: 210, to: 50, drop: 0.05, ring: 0.3, level: 0.8, click: 0.6, drive: 3 }),
    snare: crack({ skins: [185, 330], wires: 2400, bright: 5200, ring: 0.17, level: 0.55 }),
    clap: claps(1250, 0.22, 1.9),
    hat: noise('highpass', 9200, 0.035, 0.42),
    open: noise('highpass', 8200, 0.22, 0.24),
    crash: scratch,
  },
  gated: {
    ...SOFT,
    kick: kick({ from: 160, to: 46, drop: 0.09, ring: 0.34, level: 0.8, click: 0.25 }),
    snare: gatedSnare,
  },
  roots: {
    ...SOFT,
    kick: kick({ from: 100, to: 42, drop: 0.1, ring: 0.42, level: 0.9 }),
    snare: snare({ tone: 260, body: 0.7, bright: 2200, ring: 0.14, level: 0.42 }),
  },
  heavy: {
    ...SOFT,
    kick: kick({ from: 210, to: 58, drop: 0.045, ring: 0.14, level: 0.9, click: 0.8 }),
    snare: snare({ tone: 190, body: 0.75, bright: 2000, ring: 0.24, level: 0.62 }),
    hat: noise('highpass', 5200, 0.32, 0.13),
  },
  chip: {
    ...SOFT,
    kick(hit) {
      tone(hit, 'square', 180, 0.12).frequency.exponentialRampToValueAtTime(40, hit.when + 0.1)
      ringOut(hit, 0.75, 0.12)
    },
    snare: noise('bandpass', 2800, 0.12, 1.5),
    hat: noise('highpass', 9000, 0.03, 0.3),
  },
  /** Jazz drums, played with brushes. The hat is a large cymbal. */
  brushes: {
    ...SOFT,
    kick: kick({ from: 110, to: 48, drop: 0.08, ring: 0.22, level: 0.5 }),
    snare: noise('bandpass', 3600, 0.2, 0.5),
    hat(hit) {
      hiss(hit, filter(hit, 'highpass', 8200), 0.34)
      tone(hit, 'triangle', 3900, 0.2, fading(hit, 0.3, 0.2))
      ringOut(hit, 0.16, 0.34)
    },
  },
  rock: {
    ...SOFT,
    kick: kick({ from: 170, to: 50, drop: 0.07, ring: 0.26, level: 0.85, click: 0.45 }),
    snare: snare({ tone: 185, body: 0.7, bright: 2300, ring: 0.26, level: 0.58 }),
    hat: noise('highpass', 6500, 0.06, 0.27),
    open: noise('highpass', 5800, 0.34, 0.16),
  },
  /** The rim is a pair of claves, the tom a conga, the open hat a cowbell and the snare a timbale. */
  latin: {
    ...SOFT,
    kick: kick({ from: 140, to: 50, drop: 0.08, ring: 0.28, level: 0.75 }),
    snare: snare({ tone: 400, body: 0.9, bright: 4200, ring: 0.16, level: 0.38 }),
    rim: ping([2450], 0.08, 0.3),
    tom(hit) {
      tone(hit, 'sine', 370, 0.22).frequency.exponentialRampToValueAtTime(290, hit.when + 0.05)
      hiss(hit, filter(hit, 'bandpass', 1500, fading(hit, 0.35, 0.03)), 0.04)
      ringOut(hit, 0.48, 0.22)
    },
    hat: noise('bandpass', 5200, 0.07, 0.6),
    open: ping([560, 845], 0.22, 0.17),
  },
  /** Very large and slow. */
  giant: {
    ...SOFT,
    kick: kick({ from: 190, to: 44, drop: 0.07, ring: 0.42, level: 1, click: 0.5 }),
    snare: snare({ tone: 200, body: 0.9, bright: 1700, ring: 0.34, level: 0.75 }),
    clap: noise('bandpass', 1500, 0.26, 1.6),
  },
  /** The clap is a snap of the fingers. */
  silk: {
    ...SOFT,
    kick: kick({ from: 130, to: 46, drop: 0.1, ring: 0.4, level: 0.85 }),
    snare: snare({ tone: 210, body: 0.5, bright: 3000, ring: 0.16, level: 0.44 }),
    clap: noise('bandpass', 2300, 0.07, 1.7),
  },
  /** A snare that rattles along like a train. */
  train: {
    ...SOFT,
    kick: kick({ from: 130, to: 52, drop: 0.06, ring: 0.18, level: 0.7 }),
    snare: noise('bandpass', 2500, 0.09, 0.85),
  },
  /** The kick and the tom are kettledrums, the hat is a triangle. */
  orchestra: {
    ...SOFT,
    kick: kettledrum(98),
    snare: snare({ tone: 230, body: 0.35, bright: 3600, ring: 0.14, level: 0.34 }),
    tom: kettledrum(147),
    hat: ping([4180, 6350], 0.5, 0.05),
    crash: noise('highpass', 3600, 2.1, 0.16),
  },
  /** On board: boots on the planks, clapping hands, a block of wood, a hand drum and chains. */
  deck: {
    ...SOFT,
    kick: kick({ from: 125, to: 62, drop: 0.05, ring: 0.17, level: 0.9, click: 0.5 }),
    clap: noise('bandpass', 1300, 0.12, 1.2),
    rim: ping([840, 1260], 0.07, 0.4),
    tom(hit) {
      tone(hit, 'sine', 165, 0.26).frequency.exponentialRampToValueAtTime(92, hit.when + 0.1)
      ringOut(hit, 0.7, 0.26)
    },
    shaker: noise('bandpass', 8200, 0.12, 0.5),
  },
} satisfies Record<string, Drums>

export type Kit = keyof typeof KITS

export const isDrum = (sound: string): sound is Drum => sound in SOFT

const USUAL_NAMES: Record<Drum, string> = {
  kick: 'Kick',
  snare: 'Snare',
  clap: 'Clap',
  rim: 'Rim',
  tom: 'Tom',
  hat: 'Hi-hat',
  open: 'Open hi-hat',
  crash: 'Crash',
  shaker: 'Shaker',
}

/** What is hit instead in some kits. */
const OTHER_NAMES: Partial<Record<Kit, Partial<Record<Drum, string>>>> = {
  brushes: { snare: 'Brushes', hat: 'Cymbal' },
  latin: { snare: 'Timbale', rim: 'Claves', tom: 'Conga', hat: 'Scraper', open: 'Cowbell' },
  silk: { clap: 'Finger snap' },
  orchestra: { kick: 'Low kettledrum', tom: 'High kettledrum', hat: 'Triangle' },
  sampler: { crash: 'Scratch' },
  trap: { crash: 'Scratch' },
  deck: { kick: 'Boots', rim: 'Wood block', tom: 'Hand drum', shaker: 'Chains' },
}

export const drumNames = (kit: Kit): Record<Drum, string> => ({
  ...USUAL_NAMES,
  ...OTHER_NAMES[kit],
})

/** A tone that falls very fast, with a click at the start that small speakers can play too. */
function kick(how: {
  from: number
  to: number
  drop: number
  ring: number
  level: number
  click?: number
  /** How far it is turned up, so that small speakers can play it. */
  drive?: number
}) {
  return (hit: Hit) => {
    const output = how.drive ? driven(hit, how.drive) : hit.volume
    const drum = tone(hit, 'sine', how.from, how.ring, output)
    drum.frequency.exponentialRampToValueAtTime(how.to, hit.when + how.drop)
    if (how.click) hiss(hit, filter(hit, 'bandpass', 3400, fading(hit, how.click, 0.025)), 0.03)
    ringOut(hit, how.level, how.ring)
  }
}

/** The skin gives a short tone, and the wires below it a rattle. */
function snare(how: { tone: number; body: number; bright: number; ring: number; level: number }) {
  return (hit: Hit) => {
    const skin = tone(hit, 'triangle', how.tone * 1.5, 0.12, fading(hit, how.body, 0.11))
    skin.frequency.exponentialRampToValueAtTime(how.tone, hit.when + 0.03)
    hiss(
      hit,
      filter(hit, 'highpass', how.bright * 0.5, filter(hit, 'peaking', how.bright)),
      how.ring,
    )
    ringOut(hit, how.level, how.ring)
  }
}

/** Two skins that crack as they are hit, with the rattle of the wires on top. */
function crack(how: {
  skins: [number, number]
  /** The lowest and the loudest part of the rattle. */
  wires: number
  bright: number
  ring: number
  level: number
}) {
  return (hit: Hit) => {
    const skins = driven(hit, 2, fading(hit, 0.75, 0.2))
    for (const pitch of how.skins) {
      const skin = tone(hit, 'triangle', pitch * 1.7, 0.2, level(hit, 0.6, skins))
      skin.frequency.exponentialRampToValueAtTime(pitch, hit.when + 0.022)
    }
    const bright = filter(hit, 'peaking', how.bright)
    bright.gain.value = 5
    hiss(hit, filter(hit, 'highpass', how.wires, bright), how.ring)
    hiss(hit, filter(hit, 'bandpass', 1900, fading(hit, 1.6, 0.03)), 0.04) // the stick
    ringOut(hit, how.level, how.ring)
  }
}

/** Several hands that are never quite together. */
function claps(frequency: number, ring: number, loud: number) {
  return (hit: Hit) => {
    const { when, loudness } = hit
    hiss(hit, filter(hit, 'bandpass', frequency), ring)
    const { gain } = hit.volume
    gain.setValueAtTime(0, when)
    for (const late of [0, 0.011, 0.022]) {
      gain.setValueAtTime(loud * loudness, when + late)
      gain.exponentialRampToValueAtTime(loud * loudness * 0.12, when + late + 0.0105)
    }
    gain.setValueAtTime(loud * loudness * 0.8, when + 0.033)
    gain.exponentialRampToValueAtTime(0.0004, when + ring)
  }
}

/** A hand moves the record forward and back under the needle. */
function scratch(hit: Hit) {
  const { when } = hit
  const turns = [
    [0, 500],
    [0.06, 2600],
    [0.13, 420],
    [0.2, 2100],
    [0.26, 500],
  ] as const
  const needle = filter(hit, 'bandpass', 500)
  needle.Q.value = 2.5
  const voice = tone(hit, 'sawtooth', 110, 0.28, level(hit, 0.7, needle))
  for (const [late, frequency] of turns.slice(1)) {
    needle.frequency.exponentialRampToValueAtTime(frequency, when + late)
    voice.frequency.exponentialRampToValueAtTime(frequency / 4.5, when + late)
  }
  hiss(hit, needle, 0.28)
  ringOut(hit, 0.7, 0.3)
}

/** Large and full of echo, and then cut off at once. */
function gatedSnare(hit: Hit) {
  const { volume, when, loudness } = hit
  tone(hit, 'triangle', 200, 0.12, fading(hit, 0.7, 0.12))
  hiss(hit, filter(hit, 'highpass', 900), 0.26)
  volume.gain.setValueAtTime(0.26 * loudness, when)
  volume.gain.linearRampToValueAtTime(0.14 * loudness, when + 0.2)
  volume.gain.linearRampToValueAtTime(0, when + 0.24)
}

function kettledrum(pitch: number) {
  return (hit: Hit) => {
    tone(hit, 'sine', pitch * 1.06, 1).frequency.exponentialRampToValueAtTime(pitch, hit.when + 0.1)
    tone(hit, 'sine', pitch * 1.5, 0.5, fading(hit, 0.4, 0.5))
    hiss(hit, filter(hit, 'lowpass', 900, fading(hit, 0.5, 0.05)), 0.06)
    ringOut(hit, 0.62, 1)
  }
}

/** Something small and hard that is hit, such as a cowbell. */
function ping(pitches: number[], ring: number, loud: number) {
  return (hit: Hit) => {
    for (const pitch of pitches) tone(hit, 'triangle', pitch, ring)
    ringOut(hit, loud, ring)
  }
}

function noise(type: BiquadFilterType, frequency: number, ring: number, loud: number) {
  return (hit: Hit) => {
    hiss(hit, filter(hit, type, frequency), Math.max(0.2, ring))
    ringOut(hit, loud, ring)
  }
}
