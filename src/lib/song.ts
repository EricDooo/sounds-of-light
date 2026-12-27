import type { Bounds, Place } from './geography.ts'
import type { Light } from './lights/light.ts'
import { lightById, lightsIn, placeOf } from './lights/world.ts'
import type { Mood } from './music/harmony.ts'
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
  /** Changes made to single lights, by their id. Lights without one keep their usual sound. */
  instruments: Record<string, Instrument>
  volumes: Record<string, number>
  muted: string[]
  beatsPerMinute: number
  mood: Mood
  inTime: boolean
  /** From 0 to 100. */
  fog: number
  /** Whether airport beacons play along. */
  airports: boolean
  /** Whether the lights that were picked come on one by one, in the order of tonight's sunsets. */
  atSunset: boolean
}

export const RING = { smallest: 15, largest: 140, step: 5 } // kilometres
export const TEMPO = { slowest: 30, fastest: 240, step: 5 }
/** More lights than this at once turn into a wall of sound. */
export const MOST_LIGHTS = 12
export const ROUTE_POINTS = 32

export function starterSong(destination: DestinationId = 'scotland'): Song {
  const { start, route, bounds } = DESTINATIONS[destination]
  return {
    title: '',
    mode: 'listen',
    ring: { place: start as Place, radius: 60 },
    route: route as Place[],
    picked: balancedMix(lightsIn(bounds as Bounds).filter(hasOwnName)),
    instruments: {},
    volumes: {},
    muted: [],
    beatsPerMinute: 90,
    mood: 'calm',
    inTime: true,
    fog: 0,
    airports: false,
    atSunset: false,
  }
}

/** Lights without a name on the map are called after a neighbour, such as "Near Lismore". */
export const hasOwnName = (light: Light) => !/^(Near |Lone light)/.test(light.name)

const BALANCE: Partial<Record<Instrument, number>> = {
  bass: 2,
  pad: 1,
  pluck: 1,
  marimba: 1,
  bell: 2,
}
const SHORTEST_IN_MIX = 3 // light seconds

/** Takes the first lights that go well together: some of every sound, and no two patterns of the same length. */
export function balancedMix(lights: Light[]): string[] {
  const wanted = { ...BALANCE }
  const lengths = new Set<number>()
  const mix: string[] = []
  for (const { id, instrument, beatPattern } of lights) {
    const { length } = beatPattern
    if (!wanted[instrument] || lengths.has(length) || length < SHORTEST_IN_MIX) continue
    wanted[instrument]--
    lengths.add(length)
    mix.push(id)
  }
  return mix
}

export const instrumentOf = (song: Song, light: Light) =>
  song.instruments[light.id] ?? light.instrument
export const volumeOf = (song: Song, light: Light) => song.volumes[light.id] ?? 100

/** The part of the map where a song takes place. */
export function whereIs(song: Song): Bounds {
  if (song.mode === 'listen') return viewOf([song.ring.place])
  if (song.mode === 'sail') return viewOf(song.route)
  const picked = song.picked.map(lightById).filter((light) => light !== undefined)
  return viewOf(picked.length ? picked.map(placeOf) : [song.ring.place])
}
