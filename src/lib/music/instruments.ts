import { drumNames, type Drum } from './drums.ts'
import type { Arrangement } from './arrangement.ts'

/**
 * The tunes that a light can play. Every genre has its own sound for each of these, so a link works in all of them.
 * Links hold these words, so they have to stay the same.
 */
export const TUNES = [
  'bell',
  'pluck',
  'marimba',
  'pad',
  'bass',
  'lead',
  'strum',
  'chime',
  'choir',
  'keys',
] as const
export type Tune = (typeof TUNES)[number]

/** What can be chosen for a light. Links hold these words, so they have to stay the same. */
export type Instrument = Tune | Drum | 'kit'

const DRUMS: Drum[] = ['kick', 'snare', 'clap', 'rim', 'tom', 'hat', 'open', 'crash', 'shaker']

export const isTune = (instrument: string): instrument is Tune =>
  (TUNES as readonly string[]).includes(instrument)
export const isInstrument = (text: string): text is Instrument =>
  isTune(text) || text === 'kit' || (DRUMS as string[]).includes(text)

/** Everything a light can play in a genre, by the names it has there. */
export function instrumentsIn({ lights, kit }: Arrangement) {
  const names = drumNames(kit)
  const tunes = TUNES.map((tune): [Instrument, string] => [tune, lights[tune].name])
  const drums = DRUMS.map((drum): [Instrument, string] => [drum, names[drum]])
  return { tunes, drums: [['kit', 'Kick and shaker'] as [Instrument, string], ...drums] }
}

export function nameOf(instrument: Instrument, arrangement: Arrangement): string {
  const { tunes, drums } = instrumentsIn(arrangement)
  return [...tunes, ...drums].find(([id]) => id === instrument)![1]
}

/** The kit plays its kick for a strong beat and its shaker for a weak one. */
export function drumOf(instrument: Exclude<Instrument, Tune>, isStrong: boolean): Drum {
  if (instrument !== 'kit') return instrument
  return isStrong ? 'kick' : 'shaker'
}
