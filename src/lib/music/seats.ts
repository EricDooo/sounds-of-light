import type { DrumLines, Part } from '../genres/genre.ts'
import type { Light } from '../lights/light.ts'
import type { Places } from '../lights/pattern.ts'
import type { Drum } from './drums.ts'
import { BAR } from './harmony.ts'

/**
 * Without a backing track nobody plays the drums. In genres that are nothing without them, a few of the lights do. Each
 * of them takes one seat in that band, and the lights that are left play the tune.
 */
export interface Seat {
  instrument: Drum | 'bass'
  /** How many lights there have to be before this seat is taken, so that most of them still play a tune. */
  fewest: number
  /** Where its flashes are moved to, if that isn't everywhere the instrument plays. */
  places?: Places
  /** The light with the highest number gets the seat. */
  suits: (light: Light) => number
}

const often = ({ loopPattern: { flashes, length } }: Light) => flashes.length / length

// Hip hop

/** A flash every two beats, which is how often a snare is hit. In flashes per light second. */
const EVERY_OTHER_BEAT = 1 / 4
const everyOtherBeat = (light: Light) => -Math.abs(Math.log2(often(light) / EVERY_OTHER_BEAT))

/**
 * The lights that flash about every other beat are the snare and the kick, the quickest ones are the hi-hat, and the one
 * that can be seen from furthest away is the bass.
 */
export const HIPHOP_SEATS: Seat[] = [
  { instrument: 'snare', fewest: 3, suits: everyOtherBeat },
  { instrument: 'kick', fewest: 3, suits: everyOtherBeat },
  { instrument: 'hat', fewest: 5, suits: often },
  { instrument: 'bass', fewest: 6, suits: ({ reach }) => reach },
  { instrument: 'kick', fewest: 8, suits: everyOtherBeat },
  { instrument: 'hat', fewest: 10, suits: often },
]

/** The bass goes along with the kick. */
export function hiphopPlaces({ kick, snare, clap, rim, hat, shaker }: DrumLines) {
  const backbeat = snare ?? clap ?? rim
  return placesIn({
    kick,
    bass: kick,
    snare: backbeat,
    clap: clap ?? backbeat,
    hat: hat ?? shaker,
  })
}

// All other genres

const FEWEST = [3, 3, 5, 6, 8, 10]
/** Whoever chose a beat wants to hear it, even from a single light. */
const FEWEST_IF_CHOSEN = [1, 2, 4, 6, 8, 10]
const BASS_SEAT = 4
/** A light flashes about this often in a bar, so a drum that is hit more often is shared by two. */
const HITS_OF_ONE = 2

interface Band {
  drums: DrumLines
  parts: Part[]
}

/** Every drum is hit where the track has it, and the bass plays when the bass of the track does. */
export function trackPlaces({ drums, parts }: Band) {
  return placesIn({ ...drums, bass: parts.find(({ plays }) => plays === 'bass')?.line })
}

/**
 * The lights share the drums of the track: the first two drums come first, then the others. Two lights on the same drum
 * take turns, so that together they play all of it.
 */
export function trackSeats(track: Band, isChosen: boolean): Seat[] {
  const places = trackPlaces(track)
  const isLoud = (drum: Drum) => /[Xx]/.test(track.drums[drum]!)
  const names = (Object.keys(track.drums) as Drum[]).filter((drum) => drum !== 'crash')
  const [first, second, ...others] = [
    ...names.slice(0, 2),
    ...names.slice(2).filter(isLoud),
    ...names.slice(2).filter((drum) => !isLoud(drum)),
  ]
  const isShared = (drum: Drum) => hitsInBar(places[drum]!) > HITS_OF_ONE
  const again = (drum: Drum | undefined) => (drum && isShared(drum) ? drum : undefined)
  const wanted = [first, second, again(first), ...others, again(second), again(others[0])]
  const drums = wanted.filter((drum) => drum !== undefined).slice(0, FEWEST.length - 1)

  const taken = new Map<Drum, number>()
  const seats = drums.map((instrument): Omit<Seat, 'fewest'> => {
    const turn = taken.get(instrument) ?? 0
    taken.set(instrument, turn + 1)
    const turns = drums.filter((other) => other === instrument).length
    const mine = everyNth(places[instrument]!, turn, turns)
    return { instrument, places: mine, suits: (light) => suitsDrum(light, mine) }
  })
  if (places.bass) seats.splice(BASS_SEAT, 0, { instrument: 'bass', suits: suitsBass })
  return seats.map((seat, i) => ({ ...seat, fewest: (isChosen ? FEWEST_IF_CHOSEN : FEWEST)[i]! }))
}

/** Too few flashes leave holes in the beat. Too many only waste a quick light that could play something faster. */
function suitsDrum(light: Light, places: Places): number {
  const ratio = Math.log2(often(light) / (hitsInBar(places) / BAR))
  return ratio < 0 ? ratio : -ratio * 0.3
}

/** Lights that can be seen from far away are low. Only one that hardly ever flashes would leave the bass out. */
const suitsBass = (light: Light) => (often(light) >= 1 / BAR ? 1000 : 0) + light.reach

const STEPS_IN_BAR = 16
const hitsInBar = ({ steps, length }: Places) => (steps.length / length) * STEPS_IN_BAR

const everyNth = ({ steps, length }: Places, turn: number, turns: number): Places => ({
  steps: steps.filter((_, i) => i % turns === turn),
  length,
})

/** Reads the places from the lines of a track. Hits that are barely there only count if there are no others. */
function placesIn(lines: Partial<Record<Drum | 'bass', string>>) {
  const places: Partial<Record<Drum | 'bass', Places>> = {}
  for (const [name, line = ''] of Object.entries(lines)) {
    const signs = [...line.replaceAll(' ', '')]
    const where = (isHit: RegExp) => signs.flatMap((sign, step) => (isHit.test(sign) ? [step] : []))
    const loud = where(/[^.o-]/)
    const steps = loud.length ? loud : where(/o/)
    if (steps.length) places[name as Drum | 'bass'] = { steps, length: signs.length }
  }
  return places
}
