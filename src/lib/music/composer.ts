import type { Light } from '../lights/light.ts'
import type { Pattern } from '../lights/pattern.ts'
import { bassNote, chordAt, nearestInChord, padNote, type Mood } from './harmony.ts'
import { INSTRUMENTS, type Instrument } from './instruments.ts'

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

export interface Style {
  mood: Mood
  /** Whether flashes are moved onto the beat. */
  inTime: boolean
}

export interface Note {
  light: Light
  instrument: Instrument
  pitch: number
  /** When it starts and how long it is held, in light seconds. */
  time: number
  length: number
  loudness: number
  pan: number
  isStrong: boolean
}

const BEAT = 2 // light seconds
const QUICK_LOUDNESS = 0.55
const OFFBEAT_LOUDNESS = 0.8
const DOT_LOUDNESS = 0.6

export const patternOf = (light: Light, inTime: boolean): Pattern =>
  inTime ? light.beatPattern : light.pattern

/** Every note that starts after `from`, up to and including `to`. The same song always gives the same notes. */
export function compose(voices: Voice[], style: Style, from: number, to: number): Note[] {
  return voices.flatMap((voice) => {
    const start = Math.max(from, voice.entrance - 1e-6)
    return start < to ? notesOf(voice, style, start, to) : []
  })
}

function notesOf(voice: Voice, style: Style, from: number, to: number): Note[] {
  const { light, instrument, loudness, pan } = voice
  const { length, flashes } = patternOf(light, style.inTime)
  const firstRound = Math.floor((from + light.offset) / length)
  const lastRound = Math.floor((to + light.offset) / length)

  const notes: Note[] = []
  for (let round = firstRound; round <= lastRound; round++) {
    flashes.forEach((flash, i) => {
      const time = round * length + flash.start - light.offset
      if (time <= from || time > to) return
      const isStrong = flash.isDash ?? isOnBeat(time)
      notes.push({
        light,
        instrument,
        pitch: pitchFor(instrument, light, i, chordAt(style.mood, time)),
        time,
        length: flash.duration,
        loudness: loudness * accent(light, isStrong),
        pan,
        isStrong,
      })
    })
  }
  return notes
}

function pitchFor(instrument: Instrument, light: Light, flash: number, chord: number[]): number {
  if (INSTRUMENTS[instrument].isDrum) return light.pitch
  if (instrument === 'bass') return bassNote(chord, flash)
  if (instrument === 'pad') return padNote(light.pitch, chord)
  return nearestInChord(light.pitch, chord)
}

function accent(light: Light, isStrong: boolean): number {
  if (light.isQuick) return QUICK_LOUDNESS
  if (isStrong) return 1
  return light.kind === 'airport' ? DOT_LOUDNESS : OFFBEAT_LOUDNESS
}

const isOnBeat = (time: number) => Math.abs(time / BEAT - Math.round(time / BEAT)) < 0.01
