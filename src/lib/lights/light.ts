import type { Instrument } from '../music/instruments.ts'
import { inWords } from './chart.ts'
import { morsePattern, toMorse } from './morse.ts'
import { fromDurations, onTheBeat, STEP, type Pattern } from './pattern.ts'
import type { BeaconRow, LightRow } from './world-file.ts'

export type Colour = 'white' | 'red' | 'green' | 'yellow'

/** A lighthouse, or the radio beacon of an airport. Both repeat a pattern and can be played. */
export interface Light {
  id: string
  kind: 'lighthouse' | 'airport'
  name: string
  country: string
  /** The pattern in plain words. */
  description: string
  longitude: number
  latitude: number
  colour: Colour | 'radio'
  /** How far away it can be seen, in kilometres. */
  reach: number
  /** The pattern as it is on the chart, and the same one moved onto the beat. */
  pattern: Pattern
  beatPattern: Pattern
  /** Where in its pattern the light is when a song starts. Charts don't record this, so it is made up. */
  offset: number
  /** Whether the lengths of the flashes are a guess. */
  isGuess: boolean
  /** Flashes so often that it has to be played softer. */
  isQuick: boolean
  /** A MIDI note. Lights that can be seen from far away are lower. */
  pitch: number
  instrument: Instrument
}

const KM_PER_NAUTICAL_MILE = 1.852

export function lighthouse(row: LightRow, countries: string[]): Light {
  const [
    id,
    name,
    country,
    longitude,
    latitude,
    colour,
    range,
    pitch,
    character,
    group,
    durations,
    isExact,
  ] = row
  const pattern = fromDurations(durations)
  return {
    id,
    kind: 'lighthouse',
    name,
    country: countries[country]!,
    description: inWords({ character, group }, pattern.flashes.length, pattern.length),
    longitude,
    latitude,
    colour,
    reach: range * KM_PER_NAUTICAL_MILE,
    pattern,
    beatPattern: onTheBeat(pattern),
    offset: startingPoint(id),
    isGuess: !isExact,
    isQuick: character.includes('Q'),
    pitch,
    instrument: usualInstrument(character, colour, range),
  }
}

export function airport(row: BeaconRow, countries: string[]): Light {
  const [id, code, name, country, longitude, latitude] = row
  const pattern = morsePattern(code)
  return {
    id,
    kind: 'airport',
    name: `${name} (${code})`,
    country: countries[country]!,
    description: `airport beacon, ${toMorse(code)}`,
    longitude,
    latitude,
    colour: 'radio',
    reach: 14,
    pattern,
    beatPattern: pattern,
    offset: 0, // starting together, beacons of different lengths drift apart
    isGuess: false,
    isQuick: false,
    pitch: 72,
    instrument: 'kit',
  }
}

/** Lights that stay on for a while hold a note. The others get a sound for their colour. */
function usualInstrument(character: string, colour: Colour, range: number): Instrument {
  const staysOn = ['Iso', 'Oc', 'LFl'].includes(character)
  if (staysOn) return 'pad'
  if (colour === 'red') return 'pluck'
  if (colour === 'green') return 'marimba'
  return range >= 22 ? 'bass' : 'bell'
}

/** Between 0 and 30 seconds, always the same for the same light, so that a song sounds the same every time. */
function startingPoint(id: string): number {
  let hash = 7
  for (const letter of id) hash = (hash * 31 + letter.charCodeAt(0)) % 100_003
  return (hash % 61) * STEP
}
