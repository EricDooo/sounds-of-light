import { fading, filter, hiss, ringOut, tone, type Hit } from './hit.ts'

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
} satisfies Record<string, Drums>

export type Kit = keyof typeof KITS

/** A tone that falls very fast, with a click at the start that small speakers can play too. */
function kick(how: {
  from: number
  to: number
  drop: number
  ring: number
  level: number
  click?: number
}) {
  return (hit: Hit) => {
    const drum = tone(hit, 'sine', how.from, how.ring)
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

/** Large and full of echo, and then cut off at once. */
function gatedSnare(hit: Hit) {
  const { volume, when, loudness } = hit
  tone(hit, 'triangle', 200, 0.12, fading(hit, 0.7, 0.12))
  hiss(hit, filter(hit, 'highpass', 900), 0.26)
  volume.gain.setValueAtTime(0.26 * loudness, when)
  volume.gain.linearRampToValueAtTime(0.14 * loudness, when + 0.2)
  volume.gain.linearRampToValueAtTime(0, when + 0.24)
}

function noise(type: BiquadFilterType, frequency: number, ring: number, loud: number) {
  return (hit: Hit) => {
    hiss(hit, filter(hit, type, frequency), Math.max(0.2, ring))
    ringOut(hit, loud, ring)
  }
}
