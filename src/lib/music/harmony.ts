export type Mood = 'calm' | 'dark' | 'dreamy'

/** The notes of a chord without their octave, from 0 for C to 11 for B. The first is the one the bass plays. */
type Chord = number[]

/** Every mood is four chords that follow each other and start over. */
export const MOODS: Record<Mood, { name: string; chords: Chord[] }> = {
  calm: {
    name: 'Calm',
    chords: [
      [2, 6, 9, 4],
      [11, 2, 6, 9],
      [7, 11, 2, 6],
      [9, 1, 4, 11],
    ],
  },
  dark: {
    name: 'Dark',
    chords: [
      [9, 0, 4, 7],
      [5, 9, 0, 4],
      [0, 4, 7, 2],
      [4, 7, 11, 2],
    ],
  },
  dreamy: {
    name: 'Dreamy',
    chords: [
      [5, 9, 0, 4],
      [7, 11, 2, 9],
      [4, 7, 11, 2],
      [9, 0, 4, 11],
    ],
  },
}

/** How long each chord lasts, in light seconds. That is two bars. */
export const CHORD_LENGTH = 16

export function chordAt(mood: Mood, time: number): Chord {
  const { chords } = MOODS[mood]
  const nearlyNext = 1e-6 // a flash on the edge belongs to the next chord
  return chords[Math.floor(time / CHORD_LENGTH + nearlyNext) % chords.length]!
}

/** The note of the chord closest to the one a light would like to play, so that no two lights ever clash. */
export function nearestInChord(pitch: number, chord: Chord): number {
  for (let distance = 0; distance <= 6; distance++) {
    if (chord.includes((pitch - distance) % 12)) return pitch - distance
    if (chord.includes((pitch + distance) % 12)) return pitch + distance
  }
  return pitch
}

/** The bass goes back and forth between the first and the third note of the chord. */
export function bassNote(chord: Chord, flash: number): number {
  const lowestC = 36
  const pitch = lowestC + chord[flash % 2 === 0 ? 0 : 2]!
  return pitch < 38 ? pitch + 12 : pitch // small speakers can't play lower
}

/** Pads stay in the middle, where long notes don't get in the way. */
export const padNote = (pitch: number, chord: Chord) => nearestInChord(52 + (pitch % 17), chord)
