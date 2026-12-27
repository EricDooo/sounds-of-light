import { Crowd } from './crowd.ts'

type Walls = 'hall' | 'room'

/** What a genre does to the sound of everything. */
export interface Space {
  walls: Walls
  /** How loud the echo is when there is no fog. */
  echo: number
  /** Evens out how loud the genres are. */
  volume: number
  /** An echo that repeats in time with the music. */
  delay?: { beats: number; feedback: number; level: number }
  /** How far the music dips with every kick, from 0 to 1. */
  pump?: number
  /** The crackle of an old record. */
  crackle?: number
  /** Leaves out what is higher than this, as an old tape does. */
  tone?: number
}

/** Where the instruments play: an echo, the fog, and a limiter that keeps many notes at once from crackling. */
export interface Room {
  audio: BaseAudioContext
  drums: GainNode
  music: GainNode
  echo: GainNode
  /** A short recording of noise, for the drums. */
  hiss: AudioBuffer
  /** The volume of everything. */
  master: GainNode
  /** The lights that can be heard right now. */
  crowd: Crowd
  /** From 0, clear, to 1, thick fog: far away, dull and full of echo. */
  setFog(fog: number): void
  setSpace(space: Space, beatsPerMinute: number): void
  /** Makes the music dip at a kick, if the genre does that. */
  pump(when: number): void
}

const FULL_VOLUME = 1.3
const LOUDEST_INPUT = 3
const WALLS: Record<Walls, { seconds: number; softness: number }> = {
  hall: { seconds: 3, softness: 0.35 },
  room: { seconds: 0.9, softness: 0.55 },
}
const LONGEST_DELAY = 2 // seconds
const CRACKLE_SECONDS = 4
const PUMP_SECONDS = 0.24
const OPEN = 20_000 // Hz: lets everything through

export function buildRoom(audio: BaseAudioContext): Room {
  const limiter = audio.createDynamicsCompressor()
  limiter.threshold.value = -14
  limiter.ratio.value = 8
  limiter.attack.value = 0.004
  const ceiling = audio.createWaveShaper()
  ceiling.curve = softCeiling()
  // The curve only covers levels up to 1, so the sound is made smaller to go through it.
  const shrink = audio.createGain()
  shrink.gain.value = 1 / LOUDEST_INPUT
  limiter.connect(shrink).connect(ceiling).connect(audio.destination)

  const lowpass = (frequency: number) => {
    const filter = audio.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = frequency
    return filter
  }
  const gain = (level: number) => {
    const node = audio.createGain()
    node.gain.value = level
    return node
  }

  const master = gain(FULL_VOLUME)
  const evened = gain(1)
  const tone = lowpass(OPEN)
  const muffle = lowpass(OPEN)
  master.connect(evened).connect(tone).connect(muffle).connect(limiter)

  const dry = gain(1)
  const drums = gain(1)
  const music = gain(1)
  const dip = gain(1)
  drums.connect(dry)
  music.connect(dip).connect(dry)
  dry.connect(master)

  const echo = gain(0.55)
  const walls = audio.createConvolver()
  echo.connect(walls).connect(master)

  const repeats = audio.createDelay(LONGEST_DELAY)
  const worn = lowpass(2600) // each repeat is duller than the one before
  const feedback = gain(0)
  const delayed = gain(0)
  music.connect(repeats)
  repeats.connect(worn).connect(feedback).connect(repeats)
  worn.connect(delayed).connect(master)

  const crackle = gain(0)
  const record = audio.createBufferSource()
  record.buffer = crackleOf(audio)
  record.loop = true
  record.connect(crackle).connect(master)
  record.start()

  const echoes = new Map<Walls, AudioBuffer>()
  let space: Space = { walls: 'hall', echo: 0.55, volume: 1 }
  let fog = 0
  const glide = (param: AudioParam, value: number) =>
    param.setTargetAtTime(value, audio.currentTime, 0.1)

  function setFog(thickness: number) {
    fog = thickness
    glide(dry.gain, 1 - 0.72 * fog)
    glide(echo.gain, space.echo + 1.5 * fog)
    glide(muffle.frequency, OPEN * 0.05 ** fog)
  }

  function setSpace(next: Space, beatsPerMinute: number) {
    if (next.walls !== space.walls || !walls.buffer) {
      if (!echoes.has(next.walls)) echoes.set(next.walls, echoOf(audio, next.walls))
      walls.buffer = echoes.get(next.walls)!
    }
    space = next
    const { delay } = space
    if (delay) {
      const seconds = Math.min(LONGEST_DELAY, (delay.beats * 60) / beatsPerMinute)
      glide(repeats.delayTime, seconds)
    }
    glide(feedback.gain, delay?.feedback ?? 0)
    glide(delayed.gain, delay?.level ?? 0)
    glide(crackle.gain, (space.crackle ?? 0) * 0.05)
    glide(tone.frequency, space.tone ?? OPEN)
    glide(evened.gain, space.volume)
    setFog(fog)
  }

  function pump(when: number) {
    if (!space.pump) return
    dip.gain.setValueAtTime(1, when)
    dip.gain.linearRampToValueAtTime(1 - space.pump, when + 0.012)
    dip.gain.linearRampToValueAtTime(1, when + PUMP_SECONDS)
  }

  return {
    audio,
    drums,
    music,
    echo,
    hiss: noise(audio, 0.25),
    master,
    crowd: new Crowd(),
    setFog,
    setSpace,
    pump,
  }
}

export function fadeIn(room: Room) {
  room.master.gain.cancelScheduledValues(0)
  room.master.gain.setTargetAtTime(FULL_VOLUME, room.audio.currentTime, 0.03)
}

export function fadeOut(room: Room) {
  room.master.gain.cancelScheduledValues(0)
  room.master.gain.setTargetAtTime(0, room.audio.currentTime, 0.08)
}

/**
 * The limiter reacts a moment late, so the start of many drums at once still gets through. This leaves normal levels
 * alone and rounds off the ones above, so that nothing goes over 1, where speakers crackle.
 */
function softCeiling(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(4097)
  const untouched = 0.7
  const room = 0.98 - untouched
  for (let i = 0; i < curve.length; i++) {
    const level = ((i / (curve.length - 1)) * 2 - 1) * LOUDEST_INPUT
    const above = Math.max(0, Math.abs(level) - untouched)
    curve[i] =
      Math.sign(level) * (Math.min(Math.abs(level), untouched) + room * Math.tanh(above / room))
  }
  return curve
}

/** What a clap between these walls would leave behind: soft noise that dies out. */
function echoOf(audio: BaseAudioContext, walls: Walls): AudioBuffer {
  const { seconds, softness } = WALLS[walls]
  const buffer = noise(audio, seconds, 2)
  for (let channel = 0; channel < 2; channel++) {
    const samples = buffer.getChannelData(channel)
    let smooth = 0
    for (let i = 0; i < samples.length; i++) {
      smooth += softness * (samples[i]! - smooth)
      samples[i] = smooth * (1 - i / samples.length) ** 3
    }
  }
  return buffer
}

/** A quiet hiss with a tick now and then, where the needle meets dust. */
function crackleOf(audio: BaseAudioContext): AudioBuffer {
  const buffer = noise(audio, CRACKLE_SECONDS)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i]! *= 0.05
  for (let tick = 0; tick < CRACKLE_SECONDS * 14; tick++) {
    const at = Math.floor(Math.random() * (samples.length - 60))
    const loud = Math.random() ** 3
    for (let i = 0; i < 60; i++) samples[at + i]! += loud * (Math.random() * 2 - 1) * 0.9 ** i
  }
  return buffer
}

function noise(audio: BaseAudioContext, seconds: number, channels = 1): AudioBuffer {
  const buffer = audio.createBuffer(channels, audio.sampleRate * seconds, audio.sampleRate)
  for (let channel = 0; channel < channels; channel++) {
    const samples = buffer.getChannelData(channel)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  }
  return buffer
}
