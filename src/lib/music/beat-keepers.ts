import type { Light } from '../lights/light.ts'
import type { Places } from '../lights/pattern.ts'
import type { Song } from '../song.ts'
import { arrangementOf } from './arrangement.ts'
import type { Instrument } from './instruments.ts'

/** What a light plays instead of its usual tune, and where in the bar. */
export interface Keeper {
  instrument: Instrument
  places?: Places
}

/**
 * The lights that keep the beat while there is no backing track, by their id: see seats.ts. If someone chose another
 * instrument for one of them, nobody takes its place, so that a change to one light never changes the others.
 */
export function beatKeepers(song: Song, lights: Light[]): Map<string, Keeper> {
  const keepers = new Map<string, Keeper>()
  const free = lights.filter(({ kind }) => kind === 'lighthouse')
  const count = free.length
  for (const { instrument, places, fewest, suits } of arrangementOf(song).seats) {
    if (count < fewest) continue
    const best = free.reduce((a, b) => (suits(b) > suits(a) ? b : a))
    if (!song.instruments[best.id]) keepers.set(best.id, { instrument, places })
    free.splice(free.indexOf(best), 1)
  }
  return keepers
}
