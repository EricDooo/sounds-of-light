import { toMorse } from './morse.ts'

/** How a nautical chart describes a light, such as Fl(3) 30s. */
export interface ChartEntry {
  /** Fl: flashes. LFl: long flashes. Oc: mostly on, with dark blinks. Iso: on and off evenly. Q, VQ: quick. Mo: Morse. */
  character: string
  /** How many flashes in a row, such as "3" or "2+1", or the letters of a Morse light. */
  group: string
  /** Seconds before the pattern starts over. 0 if the chart doesn't say. */
  period: number
}

/** Reads exact timings such as "0.3+(2.7)", where the numbers in brackets are dark. Null if they can't be used. */
export function readTimings(text: string): number[] | null {
  const durations: number[] = []
  for (const [, bracket, number] of text.matchAll(/(\(?)\s*(\d+(?:\.\d+)?)/g)) {
    const seconds = Number(number)
    if (!seconds) continue

    const isLight = !bracket
    if (!durations.length && !isLight) return null
    const continuesLast = durations.length > 0 && (durations.length % 2 === 1) === isLight
    if (continuesLast) durations[durations.length - 1]! += seconds
    else durations.push(seconds)
  }
  return durations.length && durations.length % 2 === 0 ? durations : null
}

/** A likely version of the pattern, for charts that only give the number of flashes. Null if they give too little. */
export function guessTimings({ character, group, period }: ChartEntry): number[] | null {
  if (character === 'Q' || character === 'VQ') return quickFlashes(character, group, period)
  if (!period) return null
  if (character === 'Iso') return [period / 2, period / 2]
  if (character === 'Mo') return fillPeriod(morseFlashes(group), period)
  if (character === 'Fl') return fillPeriod(groupedFlashes(group, 0.5, period), period)
  if (character === 'LFl') return fillPeriod(groupedFlashes(group, 2, period), period)
  if (character === 'Oc') {
    const blinks = fillPeriod(groupedFlashes(group, 0.5, period), period)
    return blinks && swapLightAndDark(blinks)
  }
  return null
}

function quickFlashes(character: string, group: string, period: number): number[] | null {
  const half = character === 'Q' ? 0.5 : 0.25
  const count = parseInt(group) || 1
  if (!period || count === 1) return [half, half]
  return fillPeriod(Array<number>(count * 2).fill(half), period)
}

function groupedFlashes(group: string, on: number, period: number): number[] {
  const groups = (group.match(/\d+/g) ?? ['1']).map(Number)
  const total = groups.reduce((sum, count) => sum + count, 0)
  const isTight = total * 2 > period
  const [light, dark] = isTight ? [0.3, 0.7] : [on, 1.5]

  const durations: number[] = []
  for (const count of groups) {
    for (let i = 0; i < count; i++) durations.push(light, dark)
    durations[durations.length - 1]! += 1.5 // a longer pause after each group
  }
  return durations
}

const morseFlashes = (letters: string) =>
  [...toMorse(letters).replaceAll(' ', '')].flatMap((symbol) => [symbol === '-' ? 1.5 : 0.5, 0.5])

/** Stretches the last dark part so that the pattern lasts as long as the chart says. */
function fillPeriod(durations: number[], period: number): number[] | null {
  if (!durations.length) return null
  const total = durations.reduce((sum, seconds) => sum + seconds, 0)
  const filled = [...durations]
  filled[filled.length - 1]! += period - total
  return Math.min(...filled) > 0 ? filled : null
}

function swapLightAndDark(durations: number[]): number[] {
  const swapped: number[] = []
  for (let i = 0; i < durations.length; i += 2) swapped.push(durations[i + 1]!, durations[i]!)
  return swapped
}

/** "Fl(3)" every 30 seconds becomes "3 flashes every 30 s". */
export function inWords(
  { character, group }: Pick<ChartEntry, 'character' | 'group'>,
  flashes: number,
  length: number,
): string {
  const every = `every ${Number(length.toFixed(1))} s`
  const some = (one: string, many: string) => `${flashes} ${flashes === 1 ? one : many} ${every}`
  if (character === 'Iso') return `on and off evenly, ${every}`
  if (character === 'Oc') return some('dark blink', 'dark blinks')
  if (character === 'LFl') return some('long flash', 'long flashes')
  if (character === 'Mo') return `${group} in Morse code, ${every}`
  if (character.endsWith('Q') && flashes === 1) return `a quick flash ${every}`
  return some('flash', 'flashes')
}
