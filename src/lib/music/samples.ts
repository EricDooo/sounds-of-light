import type { Room } from './room.ts'

/** Sounds that take a moment to work out are kept, separately for each room. */
const kept = new WeakMap<Room, Map<string, unknown>>()

function keep<Thing>(room: Room, name: string, make: () => Thing): Thing {
  if (!kept.has(room)) kept.set(room, new Map())
  const things = kept.get(room)!
  if (!things.has(name)) things.set(name, make())
  return things.get(name) as Thing
}

/**
 * A plucked string: a short burst of noise that goes round and round and gets softer each time. The rounds are whole
 * samples, so the string is a little out of tune until it is played at the speed that comes with it.
 */
export function pluckedString(room: Room, frequency: number, rings: number, brightness: number) {
  const pitch = Math.round(12 * Math.log2(frequency / 440))
  const exact = 440 * 2 ** (pitch / 12)
  return keep(room, `string ${pitch} ${rings} ${brightness}`, () => {
    const { audio } = room
    const round = Math.max(2, Math.floor(audio.sampleRate / exact - 0.5))
    const seconds = Math.min(2.5, rings * 1.5 + 0.1)
    const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * seconds), audio.sampleRate)
    const samples = buffer.getChannelData(0)

    let smooth = 0
    let energy = 0
    for (let i = 0; i < round; i++) {
      smooth += brightness * (Math.random() * 2 - 1 - smooth)
      samples[i] = smooth
      energy += smooth ** 2
    }
    // Every burst is different, so this makes them equally loud.
    for (let i = 0; i < round; i++) samples[i]! *= 0.35 / Math.sqrt(energy / round)

    const remains = 10 ** (-3 / (exact * rings)) // of the level, after each round
    for (let i = round + 1; i < samples.length; i++) {
      samples[i] = remains * 0.5 * (samples[i - round]! + samples[i - round - 1]!)
    }
    return { buffer, tuning: (exact * (round + 0.5)) / audio.sampleRate }
  })
}

/**
 * Strings through an amplifier that is turned up too far, and the speaker in front of it, which swallows the shrill
 * part. It is worked out once for each note and not while it plays, or many guitars at once would be too much for a phone.
 */
export function amplifiedStrings(
  room: Room,
  frequency: number,
  how: { rings: number; brightness: number; notes?: number[]; drive: number },
  seconds: number,
) {
  const notes = how.notes ?? [0]
  const name = ['amplified', Math.round(frequency), how.rings, how.drive, seconds, ...notes]
  return keep(room, name.join(' '), () => {
    const { audio } = room
    const strings = notes.map((semitones) =>
      pluckedString(room, frequency * 2 ** (semitones / 12), how.rings, how.brightness),
    )
    // Twice as many samples as needed, or high notes would whistle
    const rate = audio.sampleRate * 2
    const sound = new Float32Array(Math.ceil(rate * seconds))
    for (const { buffer, tuning } of strings) addTo(sound, buffer.getChannelData(0), tuning / 2)
    for (let i = 0; i < sound.length; i++) sound[i] = Math.tanh(sound[i]! * how.drive)
    shape(sound, rate, 'highpass', 85)
    shape(sound, rate, 'bite', 2300)
    shape(sound, rate, 'lowpass', 4200)

    const buffer = audio.createBuffer(1, sound.length >> 1, audio.sampleRate)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = sound[i * 2]!
    return { buffer, tuning: 1 }
  })
}

/** Adds samples that are played at another speed. */
function addTo(sound: Float32Array, samples: Float32Array, speed: number) {
  const end = Math.min(sound.length, Math.floor((samples.length - 1) / speed))
  for (let i = 0; i < end; i++) {
    const at = i * speed
    const before = Math.floor(at)
    sound[i]! += samples[before]! + (at - before) * (samples[before + 1]! - samples[before]!)
  }
}

const BITE = 10 ** (5 / 40) // 5 dB louder

/** The usual filter with two poles, for samples instead of live sound. */
function shape(
  sound: Float32Array,
  rate: number,
  type: 'lowpass' | 'highpass' | 'bite',
  frequency: number,
) {
  const angle = (2 * Math.PI * frequency) / rate
  const cosine = Math.cos(angle)
  const width = Math.sin(angle) / 2
  const [b0, b1, b2, a0, a2] = {
    lowpass: [(1 - cosine) / 2, 1 - cosine, (1 - cosine) / 2, 1 + width, 1 - width],
    highpass: [(1 + cosine) / 2, -1 - cosine, (1 + cosine) / 2, 1 + width, 1 - width],
    bite: [1 + width * BITE, -2 * cosine, 1 - width * BITE, 1 + width / BITE, 1 - width / BITE],
  }[type] as [number, number, number, number, number]
  let [x1, x2, y1, y2] = [0, 0, 0, 0]
  for (let i = 0; i < sound.length; i++) {
    const x = sound[i]!
    const y = (b0 * x + b1 * x1 + b2 * x2 + 2 * cosine * y1 - a2 * y2) / a0
    ;[x2, x1, y2, y1] = [x1, x, y1, y]
    sound[i] = y
  }
}

/** A wave that is high for a part of the time and low for the rest, as in old game consoles. */
export const pulseWave = (room: Room, width: number): PeriodicWave =>
  keep(room, `pulse ${width}`, () => {
    const harmonics = 32
    const real = new Float32Array(harmonics)
    const imaginary = new Float32Array(harmonics)
    for (let n = 1; n < harmonics; n++)
      real[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * width)
    return room.audio.createPeriodicWave(real, imaginary)
  })

const MOST_OVERTONES = 60

/**
 * One turn of a voice that sings an "ah". The overtones near 680 and 1100 Hz are the loudest, because that is where a
 * mouth in that shape rings. It would sound the same through three filters, but this takes the browser far less time.
 */
export const sungWave = (room: Room, frequency: number): PeriodicWave =>
  keep(room, `sung ${frequency.toFixed(1)}`, () => {
    const highest = Math.floor(room.audio.sampleRate / 2 / frequency)
    const overtones = Math.min(MOST_OVERTONES, highest)
    const real = new Float32Array(overtones + 1)
    const imaginary = new Float32Array(overtones + 1)
    for (let n = 1; n <= overtones; n++) {
      const throat = (2 / Math.PI / n) * (n % 2 ? 1 : -1) // a sawtooth
      const parts = [
        { level: 1, ...rings(n * frequency, 680) },
        { level: 0.7, ...rings(n * frequency, 1100) },
        { level: 0.45, ...chest(n / 1.6) },
      ]
      // Each part is late by a different amount, which decides how they add up.
      imaginary[n] = throat * parts.reduce((sum, { level, onTime }) => sum + level * onTime, 0)
      real[n] = throat * parts.reduce((sum, { level, late }) => sum + level * late, 0)
    }
    return room.audio.createPeriodicWave(real, imaginary, { disableNormalization: true })
  })

/** What a hollow that rings at `peak` does to a tone. */
function rings(frequency: number, peak: number) {
  const sharpness = 2.5
  const off = sharpness * (frequency / peak - peak / frequency)
  return { onTime: 1 / (1 + off * off), late: -off / (1 + off * off) }
}

/** Lets the low overtones through. `ratio` is how far a tone is above the last one that gets through. */
function chest(ratio: number) {
  const pass = 1 - ratio * ratio
  const size = pass * pass + ratio * ratio
  return { onTime: pass / size, late: -ratio / size }
}
