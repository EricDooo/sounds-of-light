import type { Place } from './geography.ts'
import { lightById, placeOf } from './lights/world.ts'
import { MOODS, type Mood } from './music/harmony.ts'
import { isInstrument, type Instrument } from './music/instruments.ts'
import {
  MOST_LIGHTS,
  RING,
  ROUTE_POINTS,
  starterSong,
  TEMPO,
  type Mode,
  type Song,
} from './song.ts'

/**
 * A link holds a whole song, such as `#play=choose&lights=n1.n2&tempo=90`. All of it sits after the #,
 * which browsers never send to the server. Saved songs are kept as links too, so old links have to keep working.
 */
export function writeSong(song: Song): string {
  const fields = new URLSearchParams({ play: song.mode })
  const write = (name: string, value: string) => value && fields.set(name, value)

  write('title', song.title)
  if (song.mode !== 'choose') write('ring', writePlace(song.ring.place) + '_' + song.ring.radius)
  if (song.mode === 'sail') write('route', song.route.map(writePlace).join('.'))
  if (song.mode === 'choose') write('lights', song.picked.join('.'))
  write('sounds', writePairs(song.instruments))
  write('volumes', writePairs(song.volumes))
  write('muted', song.muted.join('.'))
  write('tempo', String(song.beatsPerMinute))
  write('mood', song.mood)
  if (!song.inTime) write('loose', '1')
  if (song.fog) write('fog', String(song.fog))
  if (song.airports) write('airports', '1')
  if (song.atSunset) write('sunset', '1')
  return `#${fields}`
}

/** Reads the part of an address after the #. Null if there is no song in it. Anything odd in it is left out. */
export function readSong(hash: string): Song | null {
  const fields = new URLSearchParams(hash.replace(/^#/, ''))
  const read = (name: string) => fields.get(name) ?? ''
  const mode = read('play')
  if (!isMode(mode)) return null

  const usual = starterSong()
  const route = read('route')
    .split('.')
    .map(readPlace)
    .filter((place) => place !== null)
  const picked = [...new Set(knownLights(read('lights')))].slice(0, MOST_LIGHTS)
  const mood = read('mood')
  return {
    title: read('title').slice(0, 60),
    mode,
    ring: readRing(read('ring')) ?? {
      ...usual.ring,
      place: placeOfFirst(picked) ?? usual.ring.place,
    },
    route: route.length >= 2 ? route.slice(0, ROUTE_POINTS) : usual.route,
    picked: fields.has('lights') || mode === 'choose' ? picked : usual.picked,
    instruments: readInstruments(read('sounds')),
    volumes: readVolumes(read('volumes')),
    muted: knownLights(read('muted')),
    beatsPerMinute: readNumber(read('tempo'), TEMPO.slowest, TEMPO.fastest) ?? usual.beatsPerMinute,
    mood: isMood(mood) ? mood : usual.mood,
    inTime: !read('loose'),
    fog: readNumber(read('fog'), 0, 100) ?? 0,
    airports: Boolean(read('airports')),
    atSunset: Boolean(read('sunset')),
  }
}

const isMode = (text: string): text is Mode => ['listen', 'choose', 'sail'].includes(text)
const isMood = (text: string): text is Mood => Object.hasOwn(MOODS, text)

const knownLights = (text: string) => text.split('.').filter((id) => lightById(id))

function placeOfFirst(ids: string[]): Place | null {
  const light = lightById(ids[0] ?? '')
  return light ? placeOf(light) : null
}

/** Hundredths of a degree, less than a kilometre, such as "-605_5655". */
const writePlace = (place: Place) => place.map((degrees) => Math.round(degrees * 100)).join('_')

function readPlace(text: string): Place | null {
  const match = text.match(/^(-?\d{1,5})_(-?\d{1,4})$/)
  if (!match) return null
  const [longitude, latitude] = [Number(match[1]) / 100, Number(match[2]) / 100]
  return Math.abs(longitude) <= 200 && Math.abs(latitude) <= 85 ? [longitude, latitude] : null
}

function readRing(text: string): Song['ring'] | null {
  const end = text.lastIndexOf('_')
  const place = readPlace(text.slice(0, end))
  const radius = readNumber(text.slice(end + 1), RING.smallest, RING.largest)
  return place && radius ? { place, radius } : null
}

const writePairs = (pairs: Record<string, string | number>) =>
  Object.entries(pairs)
    .map((pair) => pair.join('_'))
    .join('.')

function readPairs(text: string): [id: string, value: string][] {
  return text
    .split('.')
    .map((pair) => pair.split('_') as [string, string])
    .filter(([id, value]) => lightById(id) && value)
}

function readInstruments(text: string): Record<string, Instrument> {
  const pairs = readPairs(text).flatMap(([id, name]) => (isInstrument(name) ? [[id, name]] : []))
  return Object.fromEntries(pairs)
}

function readVolumes(text: string): Record<string, number> {
  const pairs = readPairs(text).map(([id, value]) => [id, readNumber(value, 0, 100) ?? 100])
  return Object.fromEntries(pairs)
}

function readNumber(text: string, lowest: number, highest: number): number | null {
  if (!/^\d{1,3}$/.test(text)) return null
  return Math.min(highest, Math.max(lowest, Number(text)))
}
