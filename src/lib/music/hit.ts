import type { Room } from './room.ts'

/** One note on its way to the speakers, and what an instrument needs to know to play it. */
export interface Hit {
  room: Room
  /** Everything the instrument makes goes in here. */
  volume: GainNode
  frequency: number
  /** From 0 to 1. */
  loudness: number
  /** In seconds. Only some instruments hold their notes; the others ring out by themselves. */
  length: number
  /** In seconds, on the clock of the audio. */
  when: number
}

// The parts that instruments are made of

export function tone(
  { room, volume, when }: Hit,
  shape: OscillatorType | PeriodicWave,
  frequency: number,
  length: number,
  output: AudioNode = volume,
  detune = 0,
): OscillatorNode {
  const oscillator = room.audio.createOscillator()
  if (shape instanceof PeriodicWave) oscillator.setPeriodicWave(shape)
  else oscillator.type = shape
  oscillator.frequency.setValueAtTime(frequency, when)
  oscillator.detune.value = detune
  oscillator.connect(output)
  oscillator.start(when)
  oscillator.stop(when + length)
  return oscillator
}

export function hiss({ room, when }: Hit, output: AudioNode, length = 0.2) {
  const source = room.audio.createBufferSource()
  source.buffer = room.hiss
  source.loop = length > room.hiss.duration
  source.connect(output)
  source.start(when)
  source.stop(when + length)
}

export function filter(
  { room, volume, when }: Hit,
  type: BiquadFilterType,
  frequency: number,
  output: AudioNode = volume,
) {
  const node = room.audio.createBiquadFilter()
  node.type = type
  node.frequency.setValueAtTime(Math.min(frequency, 18_000), when)
  node.connect(output)
  return node
}

export function level({ room, volume }: Hit, gain: number, output: AudioNode = volume): GainNode {
  const node = room.audio.createGain()
  node.gain.value = gain
  node.connect(output)
  return node
}

/** A level that starts high and falls to nothing. */
export function fading(hit: Hit, gain: number, seconds: number, output?: AudioNode): GainNode {
  const node = level(hit, gain, output)
  node.gain.setValueAtTime(gain, hit.when)
  node.gain.exponentialRampToValueAtTime(0.001, hit.when + seconds)
  return node
}

/** Starts almost at once and then fades away. */
export function ringOut({ volume, when, loudness }: Hit, level: number, seconds: number) {
  volume.gain.setValueAtTime(0, when)
  volume.gain.linearRampToValueAtTime(Math.max(0.001, level * loudness), when + 0.006)
  volume.gain.exponentialRampToValueAtTime(0.0004, when + seconds)
}

/** Swells, stays, and fades once the note has been held long enough. */
export function hold(
  { volume, when, loudness }: Hit,
  level: number,
  held: number,
  swell: number,
  release: number,
) {
  const loud = level * loudness
  volume.gain.setValueAtTime(0, when)
  volume.gain.linearRampToValueAtTime(loud, when + Math.min(swell, held / 2))
  volume.gain.setValueAtTime(loud, when + held)
  volume.gain.linearRampToValueAtTime(0, when + held + release)
}
