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
  /** Everything that makes a sound for this note, so that it can be stopped early. */
  sources: AudioScheduledSourceNode[]
  /** When the last of them stops. */
  end: number
}

// The parts that instruments are made of

/** Lets something sound from the start of the note, for `length` seconds. */
export function play(hit: Hit, source: AudioScheduledSourceNode, length: number) {
  source.start(hit.when)
  source.stop(hit.when + length)
  hit.sources.push(source)
  hit.end = Math.max(hit.end, hit.when + length)
}

export function tone(
  hit: Hit,
  shape: OscillatorType | PeriodicWave,
  frequency: number,
  length: number,
  output: AudioNode = hit.volume,
  detune = 0,
): OscillatorNode {
  const oscillator = hit.room.audio.createOscillator()
  if (shape instanceof PeriodicWave) oscillator.setPeriodicWave(shape)
  else oscillator.type = shape
  oscillator.frequency.setValueAtTime(frequency, hit.when)
  oscillator.detune.value = detune
  oscillator.connect(output)
  play(hit, oscillator, length)
  return oscillator
}

/**
 * Works out a value 375 times a second instead of for every sample. Nobody hears the difference in something that moves
 * as slowly as a filter or a vibrato, and it takes the browser far less time.
 */
export function moveSlowly(param: AudioParam) {
  if (param.automationRate === 'a-rate') param.automationRate = 'k-rate'
}

export function hiss(hit: Hit, output: AudioNode, length = 0.2) {
  const { room } = hit
  const source = room.audio.createBufferSource()
  source.buffer = room.hiss
  source.loop = length > room.hiss.duration
  source.connect(output)
  play(hit, source, length)
}

export function filter(
  { room, volume, when }: Hit,
  type: BiquadFilterType,
  frequency: number,
  output: AudioNode = volume,
) {
  const node = room.audio.createBiquadFilter()
  node.type = type
  moveSlowly(node.frequency)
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

const DRIVEN = new Float32Array(1025).map((_, i) => Math.tanh((i / 512 - 1) * 4) / Math.tanh(4))

/**
 * Turned up until it distorts. That adds overtones to a low tone, and those are all that the speaker of a phone or a
 * laptop can play of it. `drive` goes up to 4.
 */
export function driven(hit: Hit, drive: number, output: AudioNode = hit.volume): GainNode {
  const shaper = hit.room.audio.createWaveShaper()
  shaper.curve = DRIVEN
  shaper.connect(output)
  return level(hit, drive / 4, shaper)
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
