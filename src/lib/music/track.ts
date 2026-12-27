import type { Drum, Kit } from './drums.ts'
import type { Space } from './room.ts'
import type { Sound } from './sounds.ts'

/** Someone in the band. The line has a sign for each sixteenth note: see band.ts. */
export interface Part {
  name: string
  sound: Sound
  plays: 'bass' | 'chords' | 'arpeggio' | 'riff'
  line: string
  loudness: number
  /** Moves it up, or down if it is negative. */
  octave?: number
  /** Recorded twice, once for each ear, as rock guitars are. */
  isDouble?: boolean
}

/** A backing track: what the band plays while the lights play on top. */
export interface Track {
  name: string
  /** What it sounds like, in a sentence. */
  about: string
  beatsPerMinute: number
  /** Such as "Dm7 G7 Cmaj7". Each one lasts `chordBars` bars, and then they start over. The lights play them too. */
  chords: string
  chordBars: number
  /** What each drum does in a bar or two, and what changes in every eighth bar. */
  drums: Partial<Record<Drum, string>>
  fill?: Partial<Record<Drum, string>>
  parts: Part[]
  /** How loud the band is next to the lights, and how loud everything is. Both were found by measuring. */
  loudness: number
  volume: number
  /** Only if they are different from the rest of the genre. */
  swing?: number
  triplets?: boolean
  kit?: Kit
  space?: Partial<Omit<Space, 'volume'>>
}

/** The first one is what a genre starts with. Links hold these names, so they have to stay the same. */
export type Tracks = Record<string, Track>
