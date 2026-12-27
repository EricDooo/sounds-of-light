import type { Light } from '../lights/light.ts'
import { asPlayed, type Song } from '../song.ts'
import { arrangementOf } from './genres.ts'
import type { Instrument } from './instruments.ts'

type Role = 'snare' | 'kick' | 'hat' | 'bass'

/** Who joins the beat, and how many lights there have to be for it, so that most of them still play a tune. */
const ROLES: [Role, fewest: number][] = [
  ['snare', 3],
  ['kick', 3],
  ['hat', 5],
  ['bass', 6],
  ['kick', 8],
  ['hat', 10],
]

/** A flash every two beats, which is how often a snare is hit. In flashes per light second. */
const EVERY_OTHER_BEAT = 1 / 4

/**
 * Without a backing track nobody plays the drums, and hip hop is nothing without them. So a few of the lights do: the
 * ones that flash about every other beat are the snare and the kick, the quickest ones are the hi-hat, and the one that
 * can be seen from furthest away is the bass. If someone chose another instrument for one of them, nobody takes its
 * place, so that a change to one light never changes the others.
 */
export function beatKeepers(song: Song, lights: Light[]): Map<string, Instrument> {
  const keepers = new Map<string, Instrument>()
  const { inTime, band } = asPlayed(song)
  if (!arrangementOf(song).timing.loops || !inTime || band > 0) return keepers

  const free = lights.filter(({ kind }) => kind === 'lighthouse')
  const count = free.length
  for (const [role, fewest] of ROLES) {
    if (count < fewest) continue
    const best = free.reduce((a, b) => (fitness(role, b) > fitness(role, a) ? b : a))
    if (!song.instruments[best.id]) keepers.set(best.id, role)
    free.splice(free.indexOf(best), 1)
  }
  return keepers
}

function fitness(role: Role, { loopPattern: { flashes, length }, reach }: Light): number {
  const often = flashes.length / length
  if (role === 'hat') return often
  if (role === 'bass') return reach
  return -Math.abs(Math.log2(often / EVERY_OTHER_BEAT))
}
