import { distanceKm, placeAlong, routeLength, type Place } from './geography.ts'
import type { Light } from './lights/light.ts'
import { sunsetAt } from './lights/sunset.ts'
import { lightById, lightsAround } from './lights/world.ts'
import { bandNotes } from './music/band.ts'
import { beatKeepers } from './music/beat-keepers.ts'
import { lightNotes, type Note, type Voice } from './music/composer.ts'
import { arrangementOf } from './music/arrangement.ts'
import { BAR } from './music/harmony.ts'
import {
  AIRPORTS,
  asPlayed,
  hasBackingTrack,
  instrumentOf,
  LIGHTS,
  picksOf,
  volumeOf,
  type Song,
} from './song.ts'

const SONG_LENGTH = 32 * BAR
/** How long it takes until every light is on, when they come on at sunset. */
const SUNSET_LENGTH = 12 * BAR
const PICKED_LOUDNESS = 0.85
/** A beat needs its drums, even if the light that plays them is at the edge of the ring. */
const KEEPER_LOUDNESS = { quietest: 0.7, loudest: 0.9 }
const WIDEST_PAN = 0.8
/** Drums and basses are closer to the middle, as on any record. */
const KEEPER_PAN = 0.3
/** Lights closer together than this, in degrees, aren't spread all the way from left to right. */
const NARROWEST_SPREAD = 3
/** With more lights than this, each one gets softer, so that all of them together don't get louder. */
const CROWD = LIGHTS.usual + AIRPORTS.usual

/** When each picked light comes on, in light seconds. Empty if they are on from the start. */
export type Entrances = Map<string, number>

/** The lights that can be heard at a moment of the song, and how. */
export function voicesAt(song: Song, time: number, entrances: Entrances): Voice[] {
  const voices = song.mode === 'choose' ? pickedVoices(song, entrances) : ringVoices(song, time)
  const share = Math.min(1, (CROWD / voices.length) ** 0.7)
  const { balance } = arrangementOf(song)
  const keepers = beatKeepers(
    song,
    voices.map((voice) => voice.light),
  )
  return voices.map((voice) => {
    const volume = song.muted.includes(voice.light.id) ? 0 : volumeOf(song, voice.light) / 100
    const keeper = keepers.get(voice.light.id)
    if (!keeper) {
      const ofTune = keepers.size ? balance.tunes : 1
      return { ...voice, loudness: voice.loudness * volume * share * ofTune }
    }
    const { quietest, loudest } = KEEPER_LOUDNESS
    const ofDrums = keeper.instrument === 'bass' ? (balance.bass ?? 1) : balance.drums
    const loudness = clamp(voice.loudness, quietest, loudest) * volume * ofDrums
    return { ...voice, ...keeper, loudness, pan: voice.pan * KEEPER_PAN }
  })
}

export function notesBetween(song: Song, entrances: Entrances, from: number, to: number): Note[] {
  const heard = voicesAt(song, Math.max(0, from), entrances).filter((voice) => voice.loudness > 0)
  const arrangement = arrangementOf(song)
  const { band, inTime } = asPlayed(song)
  return [
    ...lightNotes(heard, arrangement, inTime, from, to),
    ...(hasBackingTrack(song) ? bandNotes(arrangement, band / 100, from, to) : []),
  ]
}

/** The whole song, for a file: one trip of the boat, or 32 bars. */
export function wholeSong(song: Song, entrances: Entrances): Note[] {
  const length = song.mode === 'sail' ? tripLength(song.route) : SONG_LENGTH
  const slice = 1 // light second, since the boat keeps moving
  const notes: Note[] = []
  for (let time = 0; time < length; time += slice) {
    const from = time === 0 ? -1e-3 : time // so that a note at the very start is in it
    notes.push(...notesBetween(song, entrances, from, Math.min(length, time + slice)))
  }
  return notes
}

/** Where the song is heard from: the middle of the ring, or the boat. */
export function listeningPlace(song: Song, time: number): Place {
  return song.mode === 'sail' ? boatAt(song.route, time) : song.ring.place
}

/** Longer routes take longer, within reason. In light seconds. */
export const tripLength = (route: Place[]) => clamp(routeLength(route) * 0.35, 80, 400)

/** The boat sails to the end of the route and back again. */
export function boatAt(route: Place[], time: number): Place {
  const trips = Math.max(0, time) / tripLength(route)
  const part = trips % 1
  const isGoingBack = Math.floor(trips) % 2 === 1
  return placeAlong(route, routeLength(route) * (isGoingBack ? 1 - part : part))
}

/** Spreads tonight's sunsets over the first bars of the song. The lights come on in the order it really gets dark. */
export function sunsetEntrances(picked: string[], date: Date): Entrances {
  const sunsets = picked.map(lightById).flatMap((light) => {
    const sunset = light && sunsetAt(light.longitude, light.latitude, date)
    return sunset ? [{ id: light.id, time: sunset.getTime() }] : []
  })
  const times = sunsets.map(({ time }) => time)
  const first = Math.min(...times)
  const duration = Math.max(1, Math.max(...times) - first)
  return new Map(
    sunsets.map(({ id, time }) => {
      const entrance = ((time - first) / duration) * SUNSET_LENGTH
      return [id, Math.round(entrance / BAR) * BAR]
    }),
  )
}

/** All equally loud. The one furthest west is heard on the left, and the one furthest east on the right. */
function pickedVoices(song: Song, entrances: Entrances): Voice[] {
  const lights = picksOf(song)
    .map(lightById)
    .filter((light) => light !== undefined)
  const longitudes = lights.map((light) => light.longitude)
  const [west, east] = [Math.min(...longitudes), Math.max(...longitudes)]
  const middle = (west + east) / 2
  const half = Math.max(NARROWEST_SPREAD, east - west) / 2
  return lights.map((light) => ({
    light,
    instrument: instrumentOf(song, light),
    loudness: PICKED_LOUDNESS,
    pan: panned((light.longitude - middle) / half),
    entrance: entrances.get(light.id) ?? 0,
  }))
}

/** The nearest lights are the loudest, and lights to the left are heard on the left. */
function ringVoices(song: Song, time: number): Voice[] {
  const ear = listeningPlace(song, time)
  const { radius } = song.ring
  const inRing = lightsAround(ear, radius)
  const lighthouses = inRing.filter(({ light }) => light.kind === 'lighthouse').slice(0, song.most)
  const beacons = inRing.filter(({ light }) => light.kind === 'airport').slice(0, song.mostAirports)
  return [...lighthouses, ...(song.airports ? beacons : [])].map(({ light, distance }) => ({
    light,
    instrument: instrumentOf(song, light),
    loudness: 1 - 0.85 * (distance / radius) ** 2,
    pan: panned(eastOf(light, ear) / radius),
    entrance: 0,
  }))
}

function eastOf(light: Light, place: Place): number {
  const distance = distanceKm([light.longitude, place[1]], place)
  return light.longitude < place[0] ? -distance : distance
}

const panned = (position: number) => clamp(position, -WIDEST_PAN, WIDEST_PAN)
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
