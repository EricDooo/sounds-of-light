import type { Light } from '../lights/light.ts'
import { flashesBetween, type Places, type Timing } from '../lights/pattern.ts'
import { isDrum, type Drum } from './drums.ts'
import type { Arrangement } from './arrangement.ts'
import { BEAT, bassNote, chordAt, nearestInChord, padNote, within, type Chord } from './harmony.ts'
import { drumOf, isTune, type Instrument } from './instruments.ts'
import type { Sound } from './sounds.ts'

/** A light that can be heard, and how. */
export interface Voice {
  light: Light
  instrument: Instrument
  /** Where in the bar it plays, if it shares a drum with another light. */
  places?: Places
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

/** How the flashes of a light are moved onto the beat. In some genres that depends on what the light plays. */
export const timingOf = (
  band: Arrangement,
  inTime: boolean,
  { instrument, places }: Pick<Voice, 'instrument' | 'places'>,
): Timing => ({
  ...band.timing,
  inTime,
  places: places ?? (band.places as Partial<Record<Instrument, Places>>)[instrument],
})

/** Every note that starts after `from`, up to and including `to`. The same song always gives the same notes. */
export function lightNotes(
  voices: Voice[],
  band: Arrangement,
  inTime: boolean,
  from: number,
  to: number,
): Note[] {
  const notes = voices.flatMap(({ light, instrument, places, loudness, pan, entrance }) => {
    const timing = timingOf(band, inTime, { instrument, places })
    return flashesBetween(light, timing, Math.max(from, entrance - 1e-6), to).map((flash) => {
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
    })
  })
  return band.timing.loops ? evenedOut(notes) : notes
}

/** Lights that hit the same drum at the same moment are one loud drummer, and not as loud as all of them together. */
function evenedOut(notes: Note[]): Note[] {
  const together = (a: Note, b: Note) => a.sound === b.sound && a.time === b.time
  return notes.map((note) => {
    if (!isDrum(note.sound)) return note
    const count = notes.filter((other) => together(note, other)).length
    return { ...note, loudness: note.loudness / count ** 0.8 }
  })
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
