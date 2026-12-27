import type { Instrument } from '../music/instruments.ts'
import { inWords } from './chart.ts'
import { morsePattern, toMorse } from './morse.ts'
import { asLoop, fromDurations, onTheBeat, STEP, type Pattern } from './pattern.ts'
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
  /** The pattern as it is on the chart, the same one moved onto the beat, and that one as a loop. */
  pattern: Pattern
  beatPattern: Pattern
  loopPattern: Pattern
  /** Where in its pattern the light is when a song starts. Charts don't record this, so it is made up. */
  offset: number
  /** Whether the lengths of the flashes are a guess. */
  isGuess: boolean
  /** Flashes so often that it has to be played softer. */
  isQuick: boolean
  /** A MIDI note. Lights that can be seen from far away are lower. */
  pitch: number
  /** What it plays, if nobody chooses something else. */
  instrument: Instrument
  /** What it played in the first version, which only had five sounds. */
  firstInstrument: Instrument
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
  const beatPattern = onTheBeat(pattern)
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
    beatPattern,
    loopPattern: asLoop(beatPattern),
    offset: startingPoint(id),
    isGuess: !isExact,
    isQuick: character.includes('Q'),
    pitch,
    instrument: usualInstrument(character, colour, range, pattern),
    firstInstrument: firstInstrument(character, colour, range),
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
    loopPattern: asLoop(pattern),
    offset: 0, // starting together, beacons of different lengths drift apart
    isGuess: false,
    isQuick: false,
    pitch: 72,
    instrument: 'kit',
    firstInstrument: 'kit',
  }
}

const FAR = 22 // nautical miles
const OFTEN = 5 // seconds

/**
 * Everything that sets a light apart on the chart counts: whether it stays on or flashes, its colour, how far away it can
 * be seen, how many flashes it gives and how often.
 */
function usualInstrument(
  character: string,
  colour: Colour,
  range: number,
  { flashes, length }: Pattern,
): Instrument {
  if (character === 'Oc') return 'choir' // only goes dark for a moment
  if (character === 'Iso' || character === 'LFl') return 'pad'
  if (character.includes('Q') || colour === 'yellow') return 'chime'
  if (colour === 'green') return 'keys'
  if (colour === 'red') return flashes.length === 1 ? 'pluck' : 'strum'
  if (range >= FAR) return 'bass'
  if (flashes.length === 1) return length <= OFTEN ? 'marimba' : 'bell'
  if (flashes.length === 2) return 'pluck'
  return flashes.length === 3 ? 'lead' : 'strum'
}

/** Lights that stay on for a while hold a note. The others get a sound for their colour. */
function firstInstrument(character: string, colour: Colour, range: number): Instrument {
  const staysOn = ['Iso', 'Oc', 'LFl'].includes(character)
  if (staysOn) return 'pad'
  if (colour === 'red') return 'pluck'
  if (colour === 'green') return 'marimba'
  return range >= FAR ? 'bass' : 'bell'
}

/** Between 0 and 30 seconds, always the same for the same light, so that a song sounds the same every time. */
function startingPoint(id: string): number {
  let hash = 7
  for (const letter of id) hash = (hash * 31 + letter.charCodeAt(0)) % 100_003
  return (hash % 61) * STEP
}
