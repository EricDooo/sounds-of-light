import type { Bounds, Place } from './geography.ts'
import type { Light } from './lights/light.ts'
import { lightById, lightsIn, placeOf } from './lights/world.ts'
import type { BeatId } from './genres/beats.ts'
import { firstTrack, genreOf, type GenreId } from './genres/index.ts'
import { arrangementOf, hasBand } from './music/arrangement.ts'
import type { Instrument } from './music/instruments.ts'
import { DESTINATIONS, viewOf, type DestinationId } from './places.ts'

/** How the lights are chosen: the ones in a ring, the ones someone picked, or the ones a boat sails past. */
export type Mode = 'listen' | 'choose' | 'sail'

/** Everything that decides what a song sounds like. This is what a link or a saved song holds. */
export interface Song {
  title: string
  mode: Mode
  /** The listening ring. In a boat trip it moves along with the boat. */
  ring: { place: Place; radius: number }
  route: Place[]
  picked: string[]
  /** How many lights can be heard at once. */
  most: number
  /** How many airports the ring or the boat can hear on top of that. */
  mostAirports: number
  /** Changes made to single lights, by their id. Lights without one keep their usual sound. */
  instruments: Record<string, Instrument>
  volumes: Record<string, number>
  muted: string[]
  genre: GenreId
  /** The backing track, one of those of the genre. */
  track: string
  /** The beat that someone chose instead of the one of the backing track. Empty for the usual one. */
  beat: BeatId | ''
  beatsPerMinute: number
  /** How loud the band is, from 0 to 100. At 0 the backing track is off, as in every new song. */
  band: number
  inTime: boolean
  /** Whether the lights play as they really flash, at their own speed and without a band. */
  realTime: boolean
  /** From 0 to 100. */
  fog: number
  /** Whether airport beacons play along. */
  airports: boolean
  /** Whether the lights that were picked come on one by one, in the order of tonight's sunsets. */
  atSunset: boolean
}

/** In kilometres. The small ones are closer together, to pick out a harbour or a single light. */
export const RING_SIZES = [
  2,
  3,
  4,
  5,
  6,
  8,
  10,
  12,
  ...Array.from({ length: 26 }, (_, i) => 15 + 5 * i),
]
export const TEMPO = { slowest: 30, fastest: 240, step: 5 }
/** How many lights can be heard at once. Many of them turn into a wall of sound, so usually it is a dozen. */
export const LIGHTS = { fewest: 1, most: 100, usual: 12 }
/** Beacons play much more often than lights, so usually only the nearest two join in. */
export const AIRPORTS = { fewest: 1, most: 20, usual: 2 }
export const ROUTE_POINTS = 32
/** For a backing track that is switched on. */
export const USUAL_BAND = 60
const STARTER_GENRE = 'hiphop'

export function starterSong(destination: DestinationId = 'scotland'): Song {
  const { start, route, bounds } = DESTINATIONS[destination]
  const track = firstTrack(STARTER_GENRE)
  return {
    title: '',
    mode: 'listen',
    ring: { place: start as Place, radius: 60 },
    route: route as Place[],
    picked: balancedMix(lightsIn(bounds as Bounds).filter(hasOwnName), LIGHTS.usual),
    most: LIGHTS.usual,
    mostAirports: AIRPORTS.usual,
    instruments: {},
    volumes: {},
    muted: [],
    genre: STARTER_GENRE,
    track,
    beat: '',
    beatsPerMinute: genreOf(STARTER_GENRE).tracks[track]!.beatsPerMinute,
    band: 0,
    inTime: true,
    realTime: false,
    fog: 0,
    airports: false,
    atSunset: false,
  }
}

const REAL_TEMPO = 30 // beats per minute: a second of a light then takes a second

/** The song with the settings that count right now. The others are kept for when real time is switched off again. */
export const asPlayed = (song: Song): Song =>
  song.realTime ? { ...song, beatsPerMinute: REAL_TEMPO, band: 0, inTime: false } : song

/** Whether a backing track can be heard behind the lights. */
export const hasBackingTrack = (song: Song) =>
  asPlayed(song).band > 0 && hasBand(arrangementOf(song))

/** Lights without a name on the map are called after a neighbour, such as "Near Lismore". */
export const hasOwnName = (light: Light) => !/^(Near |Lone light)/.test(light.name)

/** For the usual number of lights. */
const BALANCE: Partial<Record<Instrument, number>> = {
  bass: 2,
  pad: 1,
  pluck: 1,
  marimba: 1,
  bell: 2,
}
const SHORTEST_IN_MIX = 3 // light seconds

/** Takes the first lights that go well together: some of every sound, and few patterns of the same length. */
export function balancedMix(lights: Light[], most: number): string[] {
  const share = most / LIGHTS.usual
  const wanted = Object.fromEntries(
    Object.entries(BALANCE).map(([instrument, count]) => [instrument, Math.ceil(count * share)]),
  )
  const lengths = new Map<number, number>()
  const mix: string[] = []
  for (const { id, firstInstrument: instrument, beatPattern } of lights) {
    const { length } = beatPattern
    const alike = lengths.get(length) ?? 0
    if (!wanted[instrument] || alike >= share || length < SHORTEST_IN_MIX) continue
    wanted[instrument]--
    lengths.set(length, alike + 1)
    mix.push(id)
  }
  return mix.slice(0, most)
}

/** The picked lights that can be heard. The others wait until more are allowed again. */
export const picksOf = (song: Song) => song.picked.slice(0, song.most)

export const instrumentOf = (song: Song, light: Light) =>
  song.instruments[light.id] ?? (isFromFirst(song) ? light.firstInstrument : light.instrument)

/** Songs with a mood are from the first version, and have to keep sounding the same. */
const isFromFirst = ({ genre }: Song) => genre === 'dark' || genre === 'dreamy'

export const volumeOf = (song: Song, light: Light) => song.volumes[light.id] ?? 100

/** The part of the map where a song takes place. */
export function whereIs(song: Song): Bounds {
  if (song.mode === 'listen') return viewOf([song.ring.place])
  if (song.mode === 'sail') return viewOf(song.route)
  const picked = picksOf(song)
    .map(lightById)
    .filter((light) => light !== undefined)
  return viewOf(picked.length ? picked.map(placeOf) : [song.ring.place])
}
