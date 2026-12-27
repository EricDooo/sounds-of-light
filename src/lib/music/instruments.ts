import type { Drum } from './drums.ts'
import type { Arrangement, Tune } from './genres.ts'

/** What can be chosen for a light. Links hold these words, so they have to stay the same. */
export type Instrument = Tune | 'kit' | 'kick' | 'clap' | 'shaker'

const TUNES: Tune[] = ['bell', 'pluck', 'marimba', 'pad', 'bass']
const DRUMS: Record<Exclude<Instrument, Tune>, string> = {
  kit: 'Drum kit',
  kick: 'Kick',
  clap: 'Clap',
  shaker: 'Shaker',
}

export const isTune = (instrument: string): instrument is Tune =>
  (TUNES as string[]).includes(instrument)
export const isInstrument = (text: string): text is Instrument =>
  isTune(text) || Object.hasOwn(DRUMS, text)

/** Everything a light can play in a genre, by the names it has there. */
export const instrumentsIn = ({ lights }: Arrangement): [Instrument, string][] => [
  ...TUNES.map((tune): [Instrument, string] => [tune, lights[tune].name]),
  ...(Object.entries(DRUMS) as [Instrument, string][]),
]

/** The kit plays its kick for a strong beat and its shaker for a weak one. */
export function drumOf(instrument: Exclude<Instrument, Tune>, isStrong: boolean): Drum {
  if (instrument !== 'kit') return instrument
  return isStrong ? 'kick' : 'shaker'
}
