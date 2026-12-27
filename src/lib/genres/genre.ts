import type { Look } from '../looks.ts'
import type { Drum, Kit } from '../music/drums.ts'
import type { Tune } from '../music/instruments.ts'
import type { Space } from '../music/room.ts'
import type { Sound } from '../music/sounds.ts'
import type { BeatId } from './beats.ts'

/** What a light plays when it has one of the tunes. */
export interface LightPart {
  name: string
  sound: Sound
  /** The lowest and the highest note, if the sound only works in a part of the keyboard. */
  range?: [number, number]
}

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

export type DrumLines = Partial<Record<Drum, string>>

/** What the drums play, and how it sways. */
export interface Rhythm {
  /** What each drum does in a bar or two. */
  drums: DrumLines
  /** What changes in every eighth bar. */
  fill?: DrumLines
  /** How late every other sixteenth note comes, as a part of one. */
  swing?: number
  /** Splits every beat into three instead, as blues and jigs do. */
  triplets?: boolean
}

/** One of the beats in beats.ts, which any genre can play. */
export interface Beat extends Rhythm {
  name: string
  /** What it sounds like, in a sentence. */
  about: string
}

/** How loud the lights with a drum are, the ones with the bass, and the ones with a tune. Found by measuring. */
export interface Balance {
  drums: number
  bass?: number
  tunes: number
}

/**
 * A backing track: what the band plays while the lights play on top. Its drums are a beat from beats.ts, or its own.
 * If it has both, its own lines replace the ones of the beat.
 */
export interface Track extends Partial<Rhythm> {
  name: string
  /** What it sounds like, in a sentence. */
  about: string
  beatsPerMinute: number
  /** Such as "Dm7 G7 Cmaj7". Each one lasts `chordBars` bars, and then they start over. The lights play them too. */
  chords: string
  chordBars: number
  beat?: BeatId
  parts: Part[]
  /** How loud the band is next to the lights, and how loud everything is. Both were found by measuring. */
  levels: { band: number; all: number }
  /** Only if they are different from the rest of the genre. */
  kit?: Kit
  space?: Partial<Omit<Space, 'volume'>>
}

/** How the page looks, what the lights sound like, where they play, and the backing tracks that go with them. */
export interface Genre {
  name: string
  look: Look
  /** What a light can play. */
  lights: Record<Tune, LightPart>
  kit: Kit
  space: Omit<Space, 'volume'>
  /** The patterns of the lights start on multiples of this many light seconds, counted from `shift`. Usually 1. */
  grid?: number
  shift?: number
  swing?: number
  /** While the lights keep the beat. */
  balance: Balance
  /** For genres that live from their drums: without a backing track, a few lights always keep the beat. */
  keepsBeat?: boolean
  /** How loud its band plays a beat that someone chose, for drums so big that they would drown out the rest. */
  chosenBeatLevel?: number
  /** Put together from short pieces of other records, as hip hop is. */
  isMadeOfLoops?: boolean
  /** The first one is what the genre starts with. Links hold these names, so they have to stay the same. */
  tracks: Record<string, Track>
}

// Short ways to write all of that down

export const light = (
  name: string,
  sound: Sound,
  lowest?: number,
  highest?: number,
): LightPart => ({
  name,
  sound,
  ...(lowest !== undefined && highest !== undefined && { range: [lowest, highest] }),
})

const part =
  (plays: Part['plays']) =>
  (
    name: string,
    sound: Sound,
    loudness: number,
    line: string,
    changes: Pick<Part, 'octave' | 'isDouble'> = {},
  ): Part => ({ name, sound, plays, line, loudness, ...changes })

export const bass = part('bass')
export const chords = part('chords')
export const arpeggio = part('arpeggio')
export const riff = part('riff')

/** What drums do most often. X is an accent, x an ordinary hit and o is barely there: see band.ts. */
export const EVERY_BEAT = 'X...X...X...X...'
export const BACKBEAT = '....X.......X...'
export const SOFT_BACKBEAT = '....x.......x...'
export const HALF_TIME = '........X.......'
export const OFFBEATS = '..x...x...x...x.'
export const EIGHTHS = 'x.x.x.x.x.x.x.x.'
export const SIXTEENTHS = 'xxxxxxxxxxxxxxxx'
/** One long, two short, as on the cymbal of a jazz band. */
export const SKIPPING = 'x.xxx.xxx.xxx.xx'
export const EVERY_OTHER_BAR = 'x............... ................'
