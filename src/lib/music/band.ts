import type { Note } from './composer.ts'
import type { Drum } from './drums.ts'
import type { Part } from '../genres/genre.ts'
import type { Arrangement } from './arrangement.ts'
import { BAR, chordAt, intervalOf, lowNote, middleNote, within, type Chord } from './harmony.ts'
import { STEP, swung } from '../lights/pattern.ts'

const STEPS_IN_BAR = BAR / STEP
const BARS_TO_FILL = 8

/** How much louder a chord with a large X is. */
const ACCENT = 1.4

/** How hard a drum is hit: X is an accent and o is barely there. A dot is a rest, and a number is a roll of that many hits. */
const HITS: Record<string, number> = { X: 1, x: 0.72, o: 0.34 }

/** Hits of a drum roll grow a little, from this part of an ordinary one. */
const ROLL_START = 0.6

/**
 * The band that plays along with the lights. A line has a sign for each sixteenth note, and starts over when it ends.
 * In chords, x is all notes and X the same but louder. In tunes and basses, the signs are the ones of `intervalOf`, and
 * n is the root of the chord that comes next, already played before it, and a, just below that one, leads over to it. A
 * dot is a rest, and - holds the note.
 */
export function bandNotes(band: Arrangement, loudness: number, from: number, to: number): Note[] {
  const notes: Note[] = []
  const lastStep = Math.floor(to / STEP)
  for (let step = Math.max(0, Math.floor(from / STEP) - 1); step <= lastStep; step++) {
    const time = swung(step * STEP, band.timing)
    notes.push(
      ...drumsAt(band, step, time),
      ...band.parts.flatMap((part) => partAt(band, part, step, time)),
    )
  }
  return notes
    .filter(({ time }) => time > from && time <= to)
    .map((note) => ({ ...note, loudness: note.loudness * band.loudness * loudness }))
}

function drumsAt({ drums, fill, drumLoudness }: Arrangement, step: number, time: number): Note[] {
  const bar = Math.floor(step / STEPS_IN_BAR)
  const isFill = fill && bar % BARS_TO_FILL === BARS_TO_FILL - 1
  const lines = Object.entries(isFill ? { ...drums, ...fill } : drums) as [Drum, string][]
  return lines.flatMap(([drum, line]) => {
    const sign = signAt(line, step)
    if (/[2-4]/.test(sign)) return roll(drum, time, Number(sign), drumLoudness)
    const hit = HITS[sign]
    return hit ? [bandNote('Drums', drum, time, hit * drumLoudness)] : []
  })
}

/** Several quick hits in the time of one, as only a machine can play them. */
function roll(drum: Drum, time: number, count: number, loudest: number): Note[] {
  return Array.from({ length: count }, (_, i) => {
    const loudness = loudest * HITS.x! * (ROLL_START + ((1 - ROLL_START) * i) / count)
    const length = STEP / count
    return { ...bandNote('Drums', drum, time + i * length, loudness), length }
  })
}

function partAt(band: Arrangement, part: Part, step: number, time: number): Note[] {
  const sign = signAt(part.line, step)
  if (sign === '.' || sign === '-') return []
  let steps = 1
  while (signAt(part.line, step + steps) === '-') steps++

  const chord = chordAt(band, step * STEP)
  const next = chordAt(band, (step + steps) * STEP)
  const pitches = band.isFolded
    ? foldedPitches(part, sign, step, chord)
    : pitchesFor(band, part, sign, step, chord, next)
  return pitches.map((pitch) => ({
    ...bandNote(part.name, part.sound, time, part.loudness * (sign === 'X' ? ACCENT : 1)),
    pitch,
    length: steps * STEP,
    isDouble: part.isDouble,
  }))
}

function pitchesFor(
  { scale }: Arrangement,
  part: Part,
  sign: string,
  step: number,
  chord: Chord,
  next: Chord,
): number[] {
  const { plays, octave = 0 } = part
  if (plays === 'chords' || plays === 'arpeggio') return chordPitches(part, step, chord)
  const rootOf = ([root]: Chord) => (plays === 'bass' ? lowNote(root!) : middleNote(root!))
  const early = { n: 0, a: -1 }[sign]
  const pitch =
    early === undefined ? rootOf(chord) + intervalOf(sign, chord, scale) : rootOf(next) + early
  return [pitch + 12 * octave]
}

function chordPitches({ plays, octave = 0 }: Part, step: number, chord: Chord): number[] {
  if (plays === 'chords') return chord.map((note) => within(note, [55, 66]) + 12 * octave)
  return [within(chord[step % chord.length]!, [72, 83]) + 12 * octave]
}

/** Every note of a tune within one octave, as if it was played on the few pads of a sampler. */
function foldedPitches(part: Part, sign: string, step: number, chord: Chord): number[] {
  const { plays, octave = 0 } = part
  if (plays === 'chords' || plays === 'arpeggio') return chordPitches(part, step, chord)
  const place = plays === 'bass' ? lowNote : (note: number) => within(note, [60, 71])
  const up = sign === 'R' ? octave + 1 : octave
  return [place(noteOf(chord, sign)) + 12 * up]
}

function noteOf(chord: Chord, sign: string): number {
  if (sign === '3') return chord[1]!
  if (sign === '5') return chord[2]!
  if (sign === '7') return chord[3] ?? chord[1]!
  return chord[0]!
}

/** The spaces in a line are only there to read it better. */
function signAt(line: string, step: number): string {
  const signs = line.replaceAll(' ', '')
  return signs[step % signs.length]!
}

const bandNote = (name: string, sound: Note['sound'], time: number, loudness: number): Note => ({
  track: name,
  light: null,
  sound,
  pitch: 60,
  time,
  length: STEP,
  loudness,
  pan: 0,
})
