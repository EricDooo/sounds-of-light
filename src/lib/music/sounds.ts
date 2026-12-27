import {
  driven,
  fading,
  filter,
  hiss,
  hold,
  level,
  moveSlowly,
  play,
  ringOut,
  tone,
  type Hit,
} from './hit.ts'
import { amplifiedStrings, pluckedString, pulseWave, sungWave } from './samples.ts'

/** Every sound that can play a tune. All of them are made on the spot, without recordings. */
export const SOUNDS = {
  // The first ones, which ambient still uses

  bell(hit) {
    // A second tone shakes the first one very fast, which gives the metal sound.
    const { frequency, when, room } = hit
    const shake = room.audio.createGain()
    shake.gain.setValueAtTime(frequency * 1.6, when)
    shake.gain.exponentialRampToValueAtTime(frequency * 0.02, when + 0.7)
    tone(hit, 'sine', frequency * 3.5, 2, shake)
    shake.connect(tone(hit, 'sine', frequency, 2).frequency)
    ringOut(hit, 0.2, 2)
  },
  pluck(hit) {
    const { frequency, when } = hit
    const string = filter(hit, 'lowpass', frequency * 7)
    string.frequency.exponentialRampToValueAtTime(frequency * 1.3, when + 0.35)
    tone(hit, 'sawtooth', frequency, 0.9, string)
    tone(hit, 'triangle', frequency, 0.9, string, 6)
    ringOut(hit, 0.13, 0.9)
  },
  marimba(hit) {
    tone(hit, 'sine', hit.frequency, 0.6)
    tone(hit, 'sine', hit.frequency * 3.93, 0.1, fading(hit, 0.45, 0.07))
    ringOut(hit, 0.27, 0.6)
  },
  pad(hit) {
    const held = Math.max(hit.length, 0.4)
    const soft = filter(hit, 'lowpass', Math.min(1500, hit.frequency * 3))
    tone(hit, 'sawtooth', hit.frequency, held + 0.9, soft, -8)
    tone(hit, 'sawtooth', hit.frequency, held + 0.9, soft, 7)
    hold(hit, 0.055, held, 0.3, 0.85)
  },
  bass(hit) {
    tone(hit, 'sine', hit.frequency, 1.3)
    tone(hit, 'triangle', hit.frequency * 2, 1.3, level(hit, 0.3))
    ringOut(hit, 0.36, 1.3)
  },

  // Struck metal and wood

  vibes: struck({ ratio: 4, depth: 0.5, fall: 0.25, ring: 1.7, level: 0.24, wobble: 5.5 }),
  musicBox: struck({ ratio: 5.4, depth: 0.7, fall: 0.12, ring: 1.4, level: 0.2 }),
  kalimba: struck({ ratio: 6.2, depth: 0.9, fall: 0.05, ring: 0.7, level: 0.3 }),
  electricPiano: struck({ ratio: 14, depth: 0.5, fall: 0.3, ring: 1.5, level: 0.22, warmth: 0.9 }),
  steelDrum: struck({ ratio: 2, depth: 1.1, fall: 0.16, ring: 0.9, level: 0.24 }),
  xylophone: struck({ ratio: 3, depth: 1.2, fall: 0.03, ring: 0.32, level: 0.32 }),
  tubularBell: struck({ ratio: 1.41, depth: 1.5, fall: 1.4, ring: 2.4, level: 0.17 }),
  glassBell: struck({ ratio: 3.5, depth: 2.4, fall: 0.9, ring: 2, level: 0.18 }),

  // Strings and guitars

  cleanGuitar: plucked({ rings: 1.6, brightness: 0.35, level: 0.55 }),
  twang: plucked({ rings: 1.2, brightness: 0.9, level: 1.3, focus: 1700 }),
  acousticGuitar: plucked({ rings: 1.4, brightness: 0.62, level: 0.62 }),
  nylonGuitar: plucked({ rings: 1.3, brightness: 0.22, level: 0.58 }),
  uprightBass: plucked({ rings: 0.9, brightness: 0.12, level: 0.62, body: 0.35 }),
  slapBass: plucked({ rings: 0.7, brightness: 0.75, level: 0.63, body: 0.4 }),
  clavinet: plucked({ rings: 0.45, brightness: 0.95, level: 1.15, focus: 1600 }),
  skank: plucked({ rings: 0.2, brightness: 0.8, level: 1.6, focus: 1100 }),
  wahGuitar: plucked({ rings: 0.5, brightness: 0.9, level: 1.9, focus: 700, wah: 2200 }),
  chug: plucked({ rings: 0.2, brightness: 0.55, level: 0.18, notes: [0, 7], drive: 26 }),
  powerChord: plucked({
    rings: 4,
    brightness: 0.7,
    level: 0.056,
    notes: [-12, -5, 0],
    drive: 30,
    isHeld: true,
  }),
  leadGuitar: plucked({
    rings: 5,
    brightness: 0.8,
    level: 0.12,
    drive: 34,
    ring: 1.1,
    wobble: 5.6,
  }),
  tapping: plucked({ rings: 1.2, brightness: 0.9, level: 0.16, drive: 22, ring: 0.32 }),
  dirtyBass: plucked({ rings: 0.8, brightness: 0.6, level: 0.17, drive: 9, body: 0.5 }),
  crunchGuitar: plucked({
    rings: 3,
    brightness: 0.6,
    level: 0.075,
    notes: [0, 7, 12],
    drive: 7,
    isHeld: true,
  }),
  harp: plucked({ rings: 1.9, brightness: 0.4, level: 0.6 }),
  sitar: plucked({ rings: 1.8, brightness: 0.98, level: 0.5, focus: 1500, wobble: 5 }),
  banjo: plucked({ rings: 0.45, brightness: 0.98, level: 1.875, focus: 2100 }),
  mandolin: plucked({ rings: 0.4, brightness: 0.92, level: 1.3, focus: 2600 }),
  harpsichord: plucked({ rings: 1.1, brightness: 0.98, level: 0.88 }),
  pizzicato: plucked({ rings: 0.28, brightness: 0.3, level: 0.8, body: 0.25 }),

  // Synthesizers and winds

  horns: synth({
    waves: ['sawtooth', 'sawtooth'],
    detune: 9,
    opens: [2, 5, 0.09],
    swell: 0.05,
    release: 0.18,
    level: 0.1,
  }),
  strings: synth({
    waves: ['sawtooth', 'sawtooth', 'sawtooth'],
    detune: 14,
    opens: [4, 5, 0.4],
    swell: 0.22,
    release: 0.6,
    level: 0.06,
  }),
  tapeStrings: synth({
    waves: ['sawtooth', 'triangle'],
    detune: 16,
    opens: [2.2, 2.6, 0.5],
    swell: 0.25,
    release: 0.7,
    level: 0.075,
  }),
  polySynth: synth({
    waves: ['sawtooth', 'square'],
    detune: 10,
    opens: [7, 2.4, 0.4],
    swell: 0.01,
    release: 0.25,
    level: 0.082,
  }),
  stab: synth({
    waves: ['sawtooth', 'sawtooth'],
    detune: 12,
    opens: [9, 1.6, 0.22],
    ring: 0.42,
    level: 0.2,
    notes: [0, 7],
  }),
  synthPluck: synth({
    waves: ['sawtooth', 'square'],
    detune: 7,
    opens: [11, 1.4, 0.16],
    ring: 0.5,
    level: 0.19,
  }),
  analogBass: synth({
    waves: ['sawtooth', 'square'],
    detune: 5,
    opens: [12, 2.4, 0.14],
    ring: 0.34,
    level: 0.27,
  }),
  reese: synth({
    waves: ['sawtooth', 'sawtooth', 'sine'],
    detune: 22,
    opens: [9, 4, 0.8],
    swell: 0.02,
    release: 0.12,
    level: 0.12,
  }),
  sub: synth({
    waves: ['sine', 'triangle'],
    detune: 0,
    opens: [8, 3, 0.2],
    swell: 0.012,
    release: 0.12,
    level: 0.15,
  }),
  melodica: synth({
    waves: ['square', 'sawtooth'],
    detune: 6,
    opens: [5, 4, 0.2],
    swell: 0.05,
    release: 0.12,
    level: 0.105,
    wobble: 5,
  }),

  saxophone: synth({
    waves: ['sawtooth', 'square'],
    detune: 5,
    opens: [1.6, 4.2, 0.09],
    swell: 0.045,
    release: 0.12,
    shortest: 0.16,
    level: 0.115,
    wobble: 5.2,
  }),
  trumpet: synth({
    waves: ['sawtooth', 'sawtooth'],
    detune: 3,
    opens: [2, 7, 0.06],
    swell: 0.025,
    release: 0.09,
    shortest: 0.16,
    level: 0.111,
    wobble: 5.6,
  }),
  fiddle: synth({
    waves: ['sawtooth', 'sawtooth'],
    detune: 5,
    opens: [4, 6, 0.12],
    swell: 0.05,
    release: 0.12,
    shortest: 0.16,
    level: 0.116,
    wobble: 6,
  }),
  clarinet: synth({
    waves: ['square'],
    detune: 0,
    opens: [2.5, 3.6, 0.1],
    swell: 0.04,
    release: 0.1,
    shortest: 0.16,
    level: 0.11,
  }),
  harmonica: synth({
    waves: ['square', 'sawtooth'],
    detune: 9,
    opens: [6, 8, 0.1],
    swell: 0.04,
    release: 0.08,
    shortest: 0.16,
    level: 0.075,
    wobble: 6.2,
  }),
  theremin: synth({
    waves: ['sine', 'triangle'],
    detune: 2,
    opens: [6, 6, 0.1],
    swell: 0.05,
    release: 0.15,
    shortest: 0.2,
    level: 0.075,
    wobble: 6,
    slide: -3,
  }),
  superSaw: synth({
    waves: ['sawtooth', 'sawtooth', 'sawtooth'],
    detune: 24,
    opens: [8, 5, 0.3],
    swell: 0.01,
    release: 0.2,
    shortest: 0.16,
    level: 0.078,
  }),
  cello: synth({
    waves: ['sawtooth', 'sawtooth'],
    detune: 6,
    opens: [3, 4, 0.2],
    swell: 0.06,
    release: 0.25,
    level: 0.12,
  }),
  flute: synth({
    waves: ['triangle', 'sine'],
    detune: 3,
    opens: [5, 3, 0.15],
    swell: 0.045,
    release: 0.1,
    shortest: 0.16,
    level: 0.105,
    wobble: 5,
  }),
  accordion: synth({
    waves: ['square', 'sawtooth', 'sawtooth'],
    detune: 17,
    opens: [5, 5, 0.1],
    swell: 0.03,
    release: 0.07,
    shortest: 0.16,
    level: 0.06,
  }),
  steelGuitar: synth({
    waves: ['triangle', 'sawtooth'],
    detune: 4,
    opens: [5, 2, 0.8],
    swell: 0.02,
    release: 0.4,
    shortest: 0.16,
    level: 0.13,
    wobble: 5.4,
    slide: -2,
  }),

  /** Two singers on an "ah". */
  voices(hit) {
    const held = Math.max(0.25, hit.length)
    const wave = sungWave(hit.room, hit.frequency)
    const singers = [-13, 11].map((detune) =>
      tone(hit, wave, hit.frequency, held + 0.45, hit.volume, detune),
    )
    vibrato(hit, 5, held + 0.45, 10, singers)
    hold(hit, 0.16, held, 0.14, 0.4)
  },
  /** A bass whose filter opens and closes. It always fits a whole number of times in the note, so it stays in time. */
  wobbleBass(hit) {
    const { frequency, length } = hit
    const held = Math.max(0.12, length)
    const lid = filter(hit, 'lowpass', 620)
    lid.Q.value = 5
    wobbled(hit, Math.max(1, Math.round(held / 0.21)) / held, held, 480, lid.frequency)
    tone(hit, 'sawtooth', frequency, held + 0.06, lid, -9)
    tone(hit, 'square', frequency, held + 0.06, lid, 9)
    tone(hit, 'sine', frequency, held + 0.06, level(hit, 1.3))
    hold(hit, 0.098, held, 0.008, 0.05)
  },
  /** The same trick, but with a vowel in it: two hollows of a mouth that opens and closes. */
  growlBass(hit) {
    const { frequency, length } = hit
    const held = Math.max(0.12, length)
    const output = driven(hit, 3)
    const turns = Math.max(1, Math.round(held / 0.14)) / held
    for (const [hollow, width, loud] of [
      [520, 330, 1.5],
      [1500, 800, 1],
    ] as const) {
      const mouth = filter(hit, 'bandpass', hollow, level(hit, loud, output))
      mouth.Q.value = 3
      wobbled(hit, turns, held, width, mouth.frequency)
      tone(hit, 'sawtooth', frequency, held + 0.06, mouth, hollow > 1000 ? 12 : -12)
    }
    tone(hit, 'sine', frequency, held + 0.06, level(hit, 0.9, output))
    hold(hit, 0.17, held, 0.006, 0.05)
  },
  /** The bass machine of acid house: its filter rings loudly while it closes. */
  acidBass(hit) {
    const { frequency, when, length } = hit
    const held = Math.max(0.1, length)
    const lid = filter(hit, 'lowpass', Math.min(5200, frequency * 26), driven(hit, 2.6))
    lid.Q.value = 15
    lid.frequency.exponentialRampToValueAtTime(frequency * 3, when + 0.2)
    tone(hit, 'sawtooth', frequency, held + 0.06, level(hit, 0.5, lid))
    hold(hit, 0.17, held, 0.004, 0.05)
  },

  // Hip hop

  boom: boom({}),
  slidingBoom: boom({ slide: 12 }),
  /** A chord player's hand on an old record: dull, a little out of tune, and cut off at once. */
  choppedKeys(hit) {
    const { frequency } = hit
    const held = Math.min(1.6, Math.max(0.14, hit.length * 0.92))
    const record = filter(hit, 'lowpass', 2300)
    const waves = [
      tone(hit, 'triangle', frequency, held + 0.03, record, -5),
      tone(hit, 'sine', frequency * 2, held + 0.03, level(hit, 0.45, record), 6),
      tone(hit, 'sawtooth', frequency, held + 0.03, level(hit, 0.28, record), 4),
    ]
    vibrato(hit, 0.9, held + 0.03, 14, waves)
    hold(hit, 0.17, held, 0.004, 0.02)
  },
  /** A singer cut down to one short "ah" that slides up to its note. */
  vocalChop(hit) {
    const held = Math.min(0.34, Math.max(0.16, hit.length))
    const wave = sungWave(hit.room, hit.frequency)
    for (const detune of [-9, 8]) {
      const singer = tone(hit, wave, hit.frequency * 0.84, held + 0.05, hit.volume, detune)
      singer.frequency.exponentialRampToValueAtTime(hit.frequency, hit.when + 0.07)
    }
    hold(hit, 0.29, held, 0.012, 0.04)
  },
  whistle: synth({
    waves: ['triangle', 'sine'],
    detune: 4,
    opens: [6, 6, 0.1],
    swell: 0.03,
    release: 0.12,
    shortest: 0.22,
    level: 0.09,
    wobble: 5.4,
    slide: -5,
  }),
  brassHit: synth({
    waves: ['sawtooth', 'sawtooth'],
    detune: 11,
    opens: [2, 6, 0.05],
    ring: 0.5,
    level: 0.2,
    notes: [0, 12],
  }),
  cowbell(hit) {
    const metal = filter(hit, 'bandpass', hit.frequency * 1.9)
    tone(hit, 'square', hit.frequency, 0.36, metal)
    tone(hit, 'square', hit.frequency * 1.48, 0.36, level(hit, 0.6, metal))
    ringOut(hit, 0.3, 0.34)
  },

  piano(hit) {
    const { frequency, when } = hit
    const strings = filter(hit, 'lowpass', frequency * 8)
    strings.frequency.exponentialRampToValueAtTime(frequency * 1.6, when + 0.9)
    tone(hit, 'triangle', frequency, 1.7, strings, -2)
    tone(hit, 'sawtooth', frequency, 1.7, level(hit, 0.35, strings), 2)
    hiss(hit, filter(hit, 'bandpass', 2400, fading(hit, 0.14, 0.03)), 0.04) // the hammer
    ringOut(hit, 0.221, 1.7)
  },

  organ(hit) {
    const held = Math.max(0.16, hit.length)
    for (const [ratio, gain] of [
      [1, 1],
      [2, 0.7],
      [3, 0.45],
      [4, 0.25],
    ] as const) {
      tone(hit, 'sine', hit.frequency * ratio, held + 0.1, level(hit, gain))
    }
    hold(hit, 0.085, held, 0.012, 0.08)
  },
  organBass(hit) {
    tone(hit, 'sine', hit.frequency, 0.4)
    tone(hit, 'sine', hit.frequency * 2, 0.4, level(hit, 0.6))
    tone(hit, 'triangle', hit.frequency * 3, 0.4, fading(hit, 0.35, 0.12))
    ringOut(hit, 0.45, 0.38)
  },
  housePiano(hit) {
    const strings = filter(hit, 'lowpass', hit.frequency * 9)
    strings.frequency.exponentialRampToValueAtTime(hit.frequency * 2, hit.when + 0.5)
    tone(hit, 'sawtooth', hit.frequency, 0.9, level(hit, 0.5, strings), 3)
    tone(hit, 'triangle', hit.frequency, 0.9, strings, -3)
    tone(hit, 'sine', hit.frequency * 7.1, 0.1, fading(hit, 0.25, 0.06))
    ringOut(hit, 0.2, 0.85)
  },

  // The voices of an old game console

  square: chip(0.5, 0.28, 0.22),
  thinPulse: chip(0.125, 0.5, 0.2),
  softPulse: chip(0.25, 0.11, 0),
  chipLead(hit) {
    const held = Math.max(0.16, hit.length)
    const wave = tone(hit, pulseWave(hit.room, 0.25), hit.frequency, held + 0.04)
    wobbled(hit, 7, held + 0.04, hit.frequency * 0.008, wave.frequency)
    hold(hit, 0.14, held, 0.004, 0.03)
  },
  /** Jumps up an octave, as when a hero finds a coin. */
  coin(hit) {
    const wave = tone(hit, 'square', hit.frequency, 0.4)
    wave.frequency.setValueAtTime(hit.frequency * 2, hit.when + 0.07)
    ringOut(hit, 0.15, 0.4)
  },
  /** Goes back and forth between two octaves so fast that it sounds like one note. */
  warble(hit) {
    const wave = tone(hit, pulseWave(hit.room, 0.5), hit.frequency, 0.34)
    for (let turn = 1; turn < 9; turn++) {
      wave.frequency.setValueAtTime(hit.frequency * (turn % 2 ? 2 : 1), hit.when + turn * 0.035)
    }
    ringOut(hit, 0.22, 0.34)
  },
  /** Falls onto its note from high above, like the shots in an old game. */
  zap(hit) {
    const { frequency, when } = hit
    const wave = tone(hit, pulseWave(hit.room, 0.25), frequency * 4, 0.3)
    wave.frequency.exponentialRampToValueAtTime(frequency, when + 0.07)
    ringOut(hit, 0.32, 0.28)
  },
  triangle(hit) {
    tone(hit, 'triangle', hit.frequency, 0.3)
    ringOut(hit, 0.5, 0.28)
  },
  chipBass(hit) {
    tone(hit, 'triangle', hit.frequency, 0.24)
    tone(hit, 'square', hit.frequency, 0.24, level(hit, 0.12))
    ringOut(hit, 0.67, 0.22)
  },
} satisfies Record<string, (hit: Hit) => void>

export type Sound = keyof typeof SOUNDS

/** A tone that a second one shakes, `ratio` times as fast. The shaking is what makes the sound hard at the start. */
function struck(how: {
  ratio: number
  depth: number
  /** How fast it turns soft, in seconds. */
  fall: number
  ring: number
  level: number
  /** How often the level goes up and down in a second, as in a vibraphone. */
  wobble?: number
  /** Some of the note itself in the shaking, for a rounder sound. */
  warmth?: number
}) {
  return (hit: Hit) => {
    const { frequency, when, room } = hit
    const body = tone(hit, 'sine', frequency, how.ring)
    const shake = room.audio.createGain()
    shake.gain.setValueAtTime(frequency * how.depth * hit.loudness, when)
    shake.gain.exponentialRampToValueAtTime(frequency * 0.01, when + how.fall)
    shake.connect(body.frequency)
    tone(hit, 'sine', frequency * how.ratio, how.ring, shake)
    if (how.warmth) {
      const warm = room.audio.createGain()
      warm.gain.setValueAtTime(frequency * how.warmth, when)
      warm.gain.exponentialRampToValueAtTime(frequency * 0.15, when + how.ring)
      warm.connect(body.frequency)
      tone(hit, 'sine', frequency, how.ring, warm)
    }
    if (how.wobble)
      wobbled(hit, how.wobble, how.ring, how.level * hit.loudness * 0.22, hit.volume.gain)
    ringOut(hit, how.level, how.ring)
  }
}

/** A string that is plucked, with an amplifier if it is an electric guitar. */
function plucked(how: {
  /** How long the string itself keeps going, in seconds. */
  rings: number
  brightness: number
  level: number
  /** Plays several strings, this many semitones apart. Only with an amplifier. */
  notes?: number[]
  /** How far the amplifier is turned up. */
  drive?: number
  /** When it is cut off. */
  ring?: number
  isHeld?: boolean
  /** Adds a round tone under the string, for basses. */
  body?: number
  /** Leaves mostly the sound around this frequency. With `wah`, that moves up to there and back. */
  focus?: number
  wah?: number
  wobble?: number
}) {
  return (hit: Hit) => {
    const { room, when, frequency } = hit
    const seconds = how.isHeld
      ? Math.max(0.3, hit.length)
      : (how.ring ?? Math.min(2, how.rings * 1.2))
    let output: AudioNode = hit.volume
    if (how.focus) {
      const focus = filter(hit, 'bandpass', how.focus)
      focus.Q.value = how.wah ? 1.4 : 0.7
      if (how.wah) {
        focus.frequency.linearRampToValueAtTime(how.wah, when + 0.09)
        focus.frequency.exponentialRampToValueAtTime(how.focus, when + 0.4)
      }
      output = focus
    }

    const { buffer, tuning } = how.drive
      ? amplifiedStrings(room, frequency, { ...how, drive: how.drive }, how.isHeld ? 2.5 : seconds)
      : pluckedString(room, frequency, how.rings, how.brightness)
    const string = room.audio.createBufferSource()
    string.buffer = buffer
    string.playbackRate.setValueAtTime(tuning, when)
    if (how.wobble) wobbled(hit, how.wobble, seconds, tuning * 0.006, string.playbackRate)
    string.connect(output)
    play(hit, string, seconds + 0.3)
    if (how.body) tone(hit, 'sine', frequency, seconds, fading(hit, how.body, seconds))

    if (how.isHeld) hold(hit, how.level, seconds, 0.008, 0.25)
    else ringOut(hit, how.level, seconds)
  }
}

/** Waves through a filter that opens or closes. It is held if it has a release, and rings out otherwise. */
function synth(how: {
  waves: OscillatorType[]
  /** How far apart the waves are, in hundredths of a semitone. */
  detune: number
  /** The filter goes from the first to the second, as multiples of the note, in this many seconds. */
  opens: [from: number, to: number, seconds: number]
  level: number
  notes?: number[]
  swell?: number
  release?: number
  /** Held at least this long, in seconds, or short flashes would only make it chirp. */
  shortest?: number
  ring?: number
  wobble?: number
  /** Starts this many semitones away and slides to the note. */
  slide?: number
}) {
  const [from, to, moving] = how.opens
  return (hit: Hit) => {
    const { frequency, when, length } = hit
    const held = Math.max(how.shortest ?? 0.12, length)
    const seconds = how.ring ?? held + how.release!
    const lid = filter(hit, 'lowpass', frequency * from)
    lid.frequency.exponentialRampToValueAtTime(Math.min(18_000, frequency * to), when + moving)
    const middle = (how.waves.length - 1) / 2
    const oscillators = (how.notes ?? [0]).flatMap((semitones) =>
      how.waves.map((wave, i) => {
        const pitch = frequency * 2 ** (semitones / 12)
        const detune = middle ? ((i - middle) / middle) * how.detune : 0
        const oscillator = tone(hit, wave, pitch, seconds, lid, detune)
        if (how.slide) {
          oscillator.frequency.setValueAtTime(pitch * 2 ** (how.slide / 12), when)
          oscillator.frequency.exponentialRampToValueAtTime(pitch, when + 0.13)
        }
        return oscillator
      }),
    )
    if (how.wobble) vibrato(hit, how.wobble, seconds, 8.6, oscillators)
    if (how.ring) ringOut(hit, how.level, how.ring)
    else hold(hit, how.level, held, how.swell!, how.release!)
  }
}

/** The bass of an 808 drum machine: a kick drum that keeps ringing at the pitch of the note. */
function boom({ slide = 0 }: { slide?: number }) {
  return (hit: Hit) => {
    const { frequency, when } = hit
    const held = Math.min(1.8, Math.max(0.3, hit.length))
    const body = driven(hit, 2.6)
    const fall = level(hit, 1, body)
    fall.gain.setValueAtTime(1, when)
    fall.gain.exponentialRampToValueAtTime(0.25, when + held + 0.08)
    const wave = tone(hit, 'sine', frequency * 2.4, held + 0.08, fall)
    wave.frequency.exponentialRampToValueAtTime(frequency, when + 0.045)
    if (slide) {
      wave.frequency.setValueAtTime(frequency, when + held * 0.45)
      wave.frequency.exponentialRampToValueAtTime(frequency * 2 ** (slide / 12), when + held * 0.8)
    }
    hold(hit, 0.23, held, 0.003, 0.07)
  }
}

function chip(width: number, loud: number, ring: number) {
  return (hit: Hit) => {
    const held = Math.max(0.1, hit.length)
    tone(hit, pulseWave(hit.room, width), hit.frequency, ring || held + 0.02)
    if (ring) ringOut(hit, loud, ring)
    else hold(hit, loud, held, 0.004, 0.02)
  }
}

/** Moves the pitch of all of them up and down together, by this many hundredths of a semitone. */
function vibrato(
  hit: Hit,
  speed: number,
  seconds: number,
  depth: number,
  oscillators: OscillatorNode[],
) {
  wobbled(hit, speed, seconds, depth, ...oscillators.map(({ detune }) => detune))
}

/** Moves something up and down, `speed` times a second. */
function wobbled(hit: Hit, speed: number, seconds: number, depth: number, ...what: AudioParam[]) {
  const amount = hit.room.audio.createGain()
  amount.gain.value = depth
  for (const param of what) {
    amount.connect(param)
    if (param !== hit.volume.gain) moveSlowly(param) // the volume would crackle
  }
  tone(hit, 'sine', speed, seconds, amount)
}
