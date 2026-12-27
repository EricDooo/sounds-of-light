import type { Room } from './room.ts'

export type Instrument =
  'bell' | 'pluck' | 'marimba' | 'pad' | 'bass' | 'kit' | 'kick' | 'clap' | 'shaker'

export const INSTRUMENTS: Record<Instrument, { name: string; isDrum: boolean }> = {
  bell: { name: 'Bell', isDrum: false },
  pluck: { name: 'Pluck', isDrum: false },
  marimba: { name: 'Marimba', isDrum: false },
  pad: { name: 'Pad', isDrum: false },
  bass: { name: 'Bass', isDrum: false },
  kit: { name: 'Drum kit', isDrum: true },
  kick: { name: 'Kick', isDrum: true },
  clap: { name: 'Clap', isDrum: true },
  shaker: { name: 'Shaker', isDrum: true },
}

export const isInstrument = (name: string): name is Instrument => name in INSTRUMENTS

/** What an instrument needs to know to play one note. */
export interface Strike {
  /** A MIDI note, where 69 is the A above middle C. Drums ignore it. */
  pitch: number
  /** From 0 to 1. */
  loudness: number
  /** In seconds. Only the pad holds its notes; the others ring out by themselves. */
  length: number
  /** From -1, left, to 1, right. */
  pan: number
  /** The kit plays its kick for a strong beat and its shaker for a weak one. */
  isStrong: boolean
}

/** How much of each sound goes to the echo. Low and short sounds get less, or everything turns to mud. */
const ECHO: Partial<Record<Instrument, number>> = {
  bass: 0.15,
  kick: 0.05,
  shaker: 0.2,
  clap: 0.35,
}
const USUAL_ECHO = 0.8

/** Plays one note at `when`, in seconds on the clock of the audio. */
export function strike(room: Room, instrument: Instrument, note: Strike, when: number) {
  if (instrument === 'kit') return strike(room, note.isStrong ? 'kick' : 'shaker', note, when)

  const { audio } = room
  const volume = audio.createGain()
  const position = audio.createStereoPanner()
  const echo = audio.createGain()
  position.pan.value = note.pan
  echo.gain.value = ECHO[instrument] ?? USUAL_ECHO
  volume.connect(position)
  position.connect(room.dry)
  position.connect(echo).connect(room.echo)

  const frequency = 440 * 2 ** ((note.pitch - 69) / 12)
  SOUNDS[instrument]({ room, volume, frequency, when, ...note })
}

interface Sound extends Strike {
  room: Room
  volume: GainNode
  frequency: number
  when: number
}

const SOUNDS: Record<Exclude<Instrument, 'kit'>, (sound: Sound) => void> = {
  bell(sound) {
    // A second tone shakes the first one very fast, which gives the metal sound.
    const { frequency, when, room } = sound
    const shake = room.audio.createGain()
    shake.gain.setValueAtTime(frequency * 1.6, when)
    shake.gain.exponentialRampToValueAtTime(frequency * 0.02, when + 0.7)
    tone(sound, 'sine', frequency * 3.5, 2, shake)
    const bell = tone(sound, 'sine', frequency, 2)
    shake.connect(bell.frequency)
    ringOut(sound, 0.2, 2)
  },

  pluck(sound) {
    const { frequency, when } = sound
    const string = filter(sound, 'lowpass', frequency * 7)
    string.frequency.exponentialRampToValueAtTime(frequency * 1.3, when + 0.35)
    tone(sound, 'sawtooth', frequency, 0.9, string)
    tone(sound, 'triangle', frequency, 0.9, string, 6)
    ringOut(sound, 0.13, 0.9)
  },

  marimba(sound) {
    const { frequency, when, room, volume } = sound
    const knock = room.audio.createGain()
    knock.gain.setValueAtTime(0.45, when)
    knock.gain.exponentialRampToValueAtTime(0.001, when + 0.07)
    knock.connect(volume)
    tone(sound, 'sine', frequency, 0.6)
    tone(sound, 'sine', frequency * 3.93, 0.1, knock)
    ringOut(sound, 0.27, 0.6)
  },

  pad(sound) {
    const { frequency, when, length, loudness, volume } = sound
    const held = Math.max(length, 0.4)
    const soft = filter(sound, 'lowpass', Math.min(1500, frequency * 3))
    tone(sound, 'sawtooth', frequency, held + 0.9, soft, -8)
    tone(sound, 'sawtooth', frequency, held + 0.9, soft, 7)

    const level = 0.055 * loudness
    volume.gain.setValueAtTime(0, when)
    volume.gain.linearRampToValueAtTime(level, when + Math.min(0.3, held / 2))
    volume.gain.setValueAtTime(level, when + held)
    volume.gain.linearRampToValueAtTime(0, when + held + 0.85)
  },

  bass(sound) {
    const { frequency, room, volume } = sound
    const edge = room.audio.createGain()
    edge.gain.value = 0.3
    edge.connect(volume)
    tone(sound, 'sine', frequency, 1.3)
    tone(sound, 'triangle', frequency * 2, 1.3, edge)
    ringOut(sound, 0.36, 1.3)
  },

  kick(sound) {
    const drum = tone(sound, 'sine', 140, 0.32)
    drum.frequency.exponentialRampToValueAtTime(44, sound.when + 0.12)
    ringOut(sound, 0.6, 0.32)
  },

  clap(sound) {
    hiss(sound, filter(sound, 'bandpass', 1700))
    ringOut(sound, 0.42, 0.16)
  },

  shaker(sound) {
    hiss(sound, filter(sound, 'highpass', 6500))
    ringOut(sound, 0.16, 0.1)
  },
}

function tone(
  { room, volume, when }: Sound,
  shape: OscillatorType,
  frequency: number,
  length: number,
  output: AudioNode = volume,
  detune = 0,
): OscillatorNode {
  const oscillator = room.audio.createOscillator()
  oscillator.type = shape
  oscillator.frequency.setValueAtTime(frequency, when)
  oscillator.detune.value = detune
  oscillator.connect(output)
  oscillator.start(when)
  oscillator.stop(when + length)
  return oscillator
}

function hiss({ room, when }: Sound, output: AudioNode) {
  const source = room.audio.createBufferSource()
  source.buffer = room.hiss
  source.connect(output)
  source.start(when)
  source.stop(when + 0.2)
}

function filter({ room, volume, when }: Sound, type: BiquadFilterType, frequency: number) {
  const node = room.audio.createBiquadFilter()
  node.type = type
  node.frequency.setValueAtTime(frequency, when)
  node.connect(volume)
  return node
}

/** Starts almost at once and then fades away. */
function ringOut({ volume, when, loudness }: Sound, level: number, seconds: number) {
  volume.gain.setValueAtTime(0, when)
  volume.gain.linearRampToValueAtTime(Math.max(0.001, level * loudness), when + 0.006)
  volume.gain.exponentialRampToValueAtTime(0.0004, when + seconds)
}
