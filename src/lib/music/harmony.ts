/** The notes of a chord without their octave, from 0 for C to 11 for B: the root first, the fifth third. */
export type Chord = number[]

const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const KINDS: Record<string, number[]> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  m6: [0, 3, 7, 9],
  '6': [0, 4, 7, 9],
  '7': [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  add9: [0, 4, 7, 2],
  madd9: [0, 3, 7, 2],
  '9': [0, 4, 7, 10, 2],
  m9: [0, 3, 7, 10, 2],
  maj9: [0, 4, 7, 11, 2],
  '13': [0, 4, 7, 10, 9],
  '7#9': [0, 4, 7, 10, 3],
  sus4: [0, 5, 7],
}

/** Turns the names of chords, such as "Dm7 Bbmaj7", into their notes. */
export function chordsNamed(names: string): Chord[] {
  return names.split(' ').map((name) => {
    const [, letter, shift, kind] = name.match(/^([A-G])([b#]?)(.*)$/) ?? []
    const steps = KINDS[kind ?? '-']
    if (!steps) throw new Error(`There is no chord called ${name}`)
    const root = LETTERS[letter!]! + (shift ? { b: -1, '#': 1 }[shift]! : 0)
    return steps.map((step) => (root + step + 12) % 12)
  })
}

/** In light seconds. */
export const BEAT = 2
export const BAR = 4 * BEAT

/** Chords follow each other and start over. Each one lasts a number of bars. */
export function chordAt(
  { chords, chordBars }: { chords: Chord[]; chordBars: number },
  time: number,
) {
  const nearlyNext = 1e-6 // a flash on the edge belongs to the next chord
  return chords[Math.floor(time / (BAR * chordBars) + nearlyNext) % chords.length]!
}

/** The note of the chord closest to the one a light would like to play, so that no two lights ever clash. */
export function nearestInChord(pitch: number, chord: Chord): number {
  for (let distance = 0; distance <= 6; distance++) {
    if (chord.includes((pitch - distance) % 12)) return pitch - distance
    if (chord.includes((pitch + distance) % 12)) return pitch + distance
  }
  return pitch
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11]

/** The scale that a row of chords belongs to: the major one that has most of their notes. */
export function scaleOf(chords: Chord[]): number[] {
  const notes = chords.flat()
  const scales = Array.from({ length: 12 }, (_, root) => MAJOR.map((step) => (root + step) % 12))
  const fits = scales.map((scale) => notes.filter((note) => scale.includes(note)).length)
  return scales[fits.indexOf(Math.max(...fits))]!
}

/** Notes that are always the same distance above the root, in semitones. */
const FIXED: Record<string, number> = { r: 0, s: 1, m: 3, b: 6, R: 12, L: -5 }
/** Notes that depend on the scale: the usual distance, and the one if that is not in it. */
const IN_SCALE: Record<string, [number, number]> = {
  '2': [2, 1],
  '4': [5, 6],
  '6': [9, 8],
  '7': [10, 11],
}

/**
 * How far above the root of the chord a sign of a line is, in semitones. r, 3, 5 and 7 are notes of the chord and R is
 * the root an octave up. In between are 2, 4 and 6, which follow the scale. s is just above the root, m the minor third
 * and b the blue note, whatever the scale. L is the fifth below.
 */
export function intervalOf(sign: string, chord: Chord, scale: number[]): number {
  const [root, third, fifth, seventh] = chord as [number, number, number, number?]
  const above = (note: number) => (note - root + 12) % 12
  if (sign === '3') return above(third)
  if (sign === '5') return above(fifth)
  if (sign === '7' && seventh !== undefined && above(seventh) > 9) return above(seventh)
  const [usual, other] = IN_SCALE[sign] ?? [FIXED[sign] ?? 0, 0]
  const isInside = !(sign in IN_SCALE) || scale.includes((root + usual) % 12)
  return isInside ? usual : other
}

/** Moves a pitch by whole octaves until it lies between the two, which have to be an octave apart or more. */
export function within(pitch: number, [lowest, highest]: [number, number]): number {
  while (pitch < lowest) pitch += 12
  while (pitch > highest) pitch -= 12
  return pitch
}

/** The bass goes back and forth between the root and the fifth. */
export const bassNote = (chord: Chord, flash: number) => lowNote(chord[flash % 2 === 0 ? 0 : 2]!)

/** Small speakers can't play anything lower than this. */
export const lowNote = (note: number) => within(36 + note, [38, 49])
/** The root of a tune, with room above it. */
export const middleNote = (note: number) => within(note, [57, 68])

/** Pads stay in the middle, where long notes don't get in the way. */
export const padNote = (pitch: number, chord: Chord) => nearestInChord(52 + (pitch % 17), chord)
