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

/** Pads stay in the middle, where long notes don't get in the way. */
export const padNote = (pitch: number, chord: Chord) => nearestInChord(52 + (pitch % 17), chord)
