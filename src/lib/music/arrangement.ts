import { beatOf } from '../genres/beats.ts'
import type { Balance, DrumLines, LightPart, Part, Rhythm, Track } from '../genres/genre.ts'
import { genreOf } from '../genres/index.ts'
import type { Places, Timing } from '../lights/pattern.ts'
import type { Song } from '../song.ts'
import type { Drum, Kit } from './drums.ts'
import { chordsNamed, scaleOf, type Chord } from './harmony.ts'
import type { Tune } from './instruments.ts'
import type { Space } from './room.ts'
import { HIPHOP_SEATS, hiphopPlaces, trackPlaces, trackSeats, type Seat } from './seats.ts'

/** A genre together with one of its backing tracks and a beat: all that is needed to play. */
export interface Arrangement {
  beatsPerMinute: number
  chords: Chord[]
  /** The notes that fit all of them. */
  scale: number[]
  chordBars: number
  timing: Omit<Timing, 'inTime'>
  lights: Record<Tune, LightPart>
  kit: Kit
  drums: DrumLines
  fill?: DrumLines
  parts: Part[]
  /** For the lights that keep the beat. There are none while a backing track does. */
  seats: Seat[]
  balance: Balance
  /** Where lights that play a drum or the bass can be, if the patterns are loops. */
  places: Partial<Record<Drum | 'bass', Places>>
  /** Whether its tunes stay within one octave. */
  isFolded: boolean
  /** How loud the band is next to the lights. */
  loudness: number
  /** How loud its drums are next to the rest of it. */
  drumLoudness: number
  space: Space
}

/** What decides how a song is arranged. */
type Style = Pick<Song, 'genre' | 'track'> &
  Partial<Pick<Song, 'beat' | 'band' | 'inTime' | 'realTime'>>

const EVEN: Balance = { drums: 1, tunes: 1 }

const arrangements = new Map<string, Arrangement>()

export function arrangementOf(style: Style): Arrangement {
  const { genre, track, beat = '' } = style
  const isAlone = areAlone(style)
  const name = `${genre} ${track} ${beat} ${isAlone}`
  if (!arrangements.has(name)) arrangements.set(name, arrange(genre, track, beat, isAlone))
  return arrangements.get(name)!
}

/** Whether the lights have to keep the beat themselves. Some genres only do that if someone chose a beat. */
function areAlone({ genre, track, beat, band, inTime, realTime }: Style): boolean {
  const { keepsBeat, tracks } = genreOf(genre)
  const hasNoBand = band === 0 || !tracks[track]!.parts.length
  return hasNoBand && !!inTime && !realTime && !!(beat || keepsBeat)
}

function arrange(
  id: Song['genre'],
  trackId: string,
  beat: Song['beat'],
  isAlone: boolean,
): Arrangement {
  const genre = genreOf(id)
  const track = genre.tracks[trackId]!
  const { grid = 1, shift = 0, isMadeOfLoops = false } = genre
  const { drums = {}, fill, swing = 0, triplets } = beat ? beatOf(beat) : rhythmOf(genre, track)
  const chords = chordsNamed(track.chords)
  return {
    beatsPerMinute: track.beatsPerMinute,
    chords,
    scale: scaleOf(chords),
    chordBars: track.chordBars,
    timing: { grid, shift, swing, triplets, loops: isMadeOfLoops || isAlone },
    lights: genre.lights,
    kit: track.kit ?? genre.kit,
    drums,
    fill,
    parts: track.parts,
    ...seatsAndPlaces({ drums, parts: track.parts }, { isMadeOfLoops, isAlone, isChosen: !!beat }),
    balance: isAlone ? genre.balance : EVEN,
    isFolded: isMadeOfLoops,
    loudness: track.levels.band,
    drumLoudness: (beat && genre.chosenBeatLevel) || 1,
    space: { ...genre.space, volume: track.levels.all, ...track.space },
  }
}

/** Hip hop has seats of its own, as long as nobody chose another beat for the lights. */
function seatsAndPlaces(
  band: Pick<Arrangement, 'drums' | 'parts'>,
  is: { isMadeOfLoops: boolean; isAlone: boolean; isChosen: boolean },
): Pick<Arrangement, 'seats' | 'places'> {
  if (is.isMadeOfLoops && !(is.isAlone && is.isChosen))
    return { seats: is.isAlone ? HIPHOP_SEATS : [], places: hiphopPlaces(band.drums) }
  if (!is.isAlone) return { seats: [], places: {} }
  return { seats: trackSeats(band, is.isChosen), places: trackPlaces(band) }
}

/** The beat of a track. What it changes comes last. */
const rhythmOf = ({ swing }: Pick<Rhythm, 'swing'>, track: Track): Partial<Rhythm> => ({
  ...(track.beat ? beatOf(track.beat) : { swing }),
  ...track,
})

export const hasBand = ({ parts }: Arrangement) => parts.length > 0
