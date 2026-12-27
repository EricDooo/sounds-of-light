import type { Light } from '../lights/light.ts'
import { flashesBetween, type Timing } from '../lights/pattern.ts'
import type { Drum } from './drums.ts'
import type { Arrangement } from './genres.ts'
import { BEAT, bassNote, chordAt, nearestInChord, padNote, within, type Chord } from './harmony.ts'
import { drumOf, isTune, type Instrument } from './instruments.ts'
import type { Sound } from './sounds.ts'

/** A light that can be heard, and how. */
export interface Voice {
  light: Light
  instrument: Instrument
  /** From 0 to 1. */
  loudness: number
  /** From -1, left, to 1, right. */
  pan: number
  /** The light second in which it comes on. Before that it is silent. */
  entrance: number
}

export interface Note {
  /** What a MIDI file calls it: the name of the light, or of someone in the band. */
  track: string
  /** Null for the band. */
  light: Light | null
  sound: Sound | Drum
  pitch: number
  /** When it starts and how long it is held, in light seconds. */
  time: number
  length: number
  loudness: number
  pan: number
  /** Played once for each ear. */
  isDouble?: boolean
}

const QUICK_LOUDNESS = 0.55
const OFFBEAT_LOUDNESS = 0.8
const DOT_LOUDNESS = 0.6

export const timingOf = (band: Arrangement, inTime: boolean): Timing => ({ ...band.timing, inTime })

/** Every note that starts after `from`, up to and including `to`. The same song always gives the same notes. */
export function lightNotes(
  voices: Voice[],
  band: Arrangement,
  inTime: boolean,
  from: number,
  to: number,
): Note[] {
  const timing = timingOf(band, inTime)
  return voices.flatMap(({ light, instrument, loudness, pan, entrance }) =>
    flashesBetween(light, timing, Math.max(from, entrance - 1e-6), to).map((flash) => {
      const isStrong = flash.isDash ?? isOnBeat(flash.time)
      return {
        track: light.name,
        light,
        ...soundOf(band, instrument, isStrong),
        pitch: pitchFor(band, instrument, light, flash.index, chordAt(band, flash.time)),
        time: flash.time,
        length: flash.duration,
        loudness: loudness * accent(light, isStrong),
        pan,
      }
    }),
  )
}

const soundOf = (band: Arrangement, instrument: Instrument, isStrong: boolean) => ({
  sound: isTune(instrument) ? band.lights[instrument].sound : drumOf(instrument, isStrong),
})

function pitchFor(
  band: Arrangement,
  instrument: Instrument,
  light: Light,
  flash: number,
  chord: Chord,
): number {
  if (!isTune(instrument)) return light.pitch
  if (instrument === 'bass') return bassNote(chord, flash)
  if (instrument === 'pad' || instrument === 'choir') return padNote(light.pitch, chord)
  const { range } = band.lights[instrument]
  return nearestInChord(range ? within(light.pitch, range) : light.pitch, chord)
}

function accent(light: Light, isStrong: boolean): number {
  if (light.isQuick) return QUICK_LOUDNESS
  if (isStrong) return 1
  return light.kind === 'airport' ? DOT_LOUDNESS : OFFBEAT_LOUDNESS
}

const isOnBeat = (time: number) => Math.abs(time / BEAT - Math.round(time / BEAT)) < 0.01
