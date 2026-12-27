/** One flash of a light, or one beep of a radio beacon. Times are in the light's own seconds. */
export interface Flash {
  start: number
  duration: number
  /** The long beep of Morse code. */
  isDash?: boolean
}

/** What a light does before it starts over. */
export interface Pattern {
  length: number
  flashes: Flash[]
}

/** The beat that everything is rounded to: half a second of light time is a sixteenth note. */
export const STEP = 0.5

/** Makes a pattern from how long the light is on, off, on, off and so on. */
export function fromDurations(durations: number[]): Pattern {
  const flashes: Flash[] = []
  let time = 0
  durations.forEach((duration, i) => {
    if (i % 2 === 0) flashes.push({ start: time, duration })
    time += duration
  })
  return { length: time, flashes }
}

/** Moves every flash to the nearest step, so that lights with different patterns share one beat. */
export function onTheBeat(pattern: Pattern): Pattern {
  const length = Math.max(STEP, toStep(pattern.length))
  const flashes: Flash[] = []
  for (const flash of pattern.flashes) {
    const start = toStep(flash.start) % length
    const isTaken = flashes.some((other) => other.start === start)
    if (!isTaken)
      flashes.push({ ...flash, start, duration: Math.max(STEP, toStep(flash.duration)) })
  }
  return { length, flashes }
}

/** Makes a pattern last one, two, four or more beats, so that all of them together come round again as one loop. */
export function asLoop(pattern: Pattern): Pattern {
  const nearest = 2 ** Math.round(Math.log2(pattern.length))
  const lastStart = Math.max(...pattern.flashes.map(({ start }) => start))
  const shortest = 2 ** Math.ceil(Math.log2(lastStart + STEP)) // no flash gets lost
  const length = Math.max(nearest, shortest)
  if (length === pattern.length) return pattern
  const flashes = pattern.flashes.map((flash) => ({
    ...flash,
    duration: Math.min(flash.duration, length - flash.start),
  }))
  return { length, flashes }
}

/** How far into its pattern a light is, from 0 up to the length of the pattern. */
export function phaseAt(pattern: Pattern, offset: number, time: number): number {
  const phase = (time + offset) % pattern.length
  return phase < 0 ? phase + pattern.length : phase
}

export const isLit = (pattern: Pattern, phase: number) =>
  pattern.flashes.some(({ start, duration }) => phase >= start && phase < start + duration)

const toStep = (seconds: number) => Math.round(seconds / STEP) * STEP

/** How the flashes of all lights are brought together into one rhythm. */
export interface Timing {
  /** Whether flashes are moved onto the beat at all. */
  inTime: boolean
  /** Patterns start on multiples of this many light seconds, counted from `shift`. */
  grid: number
  shift: number
  /** How late every other sixteenth note comes, as a part of one. */
  swing: number
  /** Splits every beat into three instead, as blues, gospel and jigs do. */
  triplets?: boolean
  /** Whether every pattern is made to fit into a loop. */
  loops?: boolean
  /** The only sixteenth notes that a flash can be moved to. Usually it can be any of them. */
  places?: Places
}

/** Some of the sixteenth notes in a bar or two, such as the ones where a beat has its snare. */
export interface Places {
  steps: number[]
  /** After this many sixteenth notes they start over. */
  length: number
}

interface Flashing {
  pattern: Pattern
  beatPattern: Pattern
  loopPattern: Pattern
  offset: number
}

/** The pattern that a light really plays. */
export function patternIn({ inTime, loops }: Timing, light: Flashing): Pattern {
  if (!inTime) return light.pattern
  return loops ? light.loopPattern : light.beatPattern
}

/** Every flash that starts after `from`, up to and including `to`, with its place in the pattern. */
export function flashesBetween(light: Flashing, timing: Timing, from: number, to: number) {
  const { length, flashes } = patternIn(timing, light)
  const places = timing.inTime ? timing.places : undefined
  // Moving a flash onto the beat can bring it here from the round before or after, or from further away.
  const furthest = places ? places.length * STEP : 0
  const firstRound = Math.floor((from - furthest + light.offset) / length) - 1
  const lastRound = Math.floor((to + furthest + light.offset) / length) + 1

  const found: { time: number; duration: number; index: number; isDash?: boolean }[] = []
  for (let round = firstRound; round <= lastRound; round++) {
    const start = startOf(round * length - light.offset, length, timing)
    flashes.forEach((flash, index) => {
      const exact = start + flash.start
      const moved = places ? nearestPlace(exact, places) : exact
      const time = timing.inTime ? swung(moved, timing) : moved
      if (time <= from || time > to) return
      const isTaken = places && found.some((other) => other.time === time)
      if (!isTaken) found.push({ ...flash, time, index })
    })
  }
  return found
}

function nearestPlace(time: number, { steps, length }: Places): number {
  const step = Math.round(time / STEP)
  const start = Math.floor(step / length) * length
  const around = [-length, 0, length].flatMap((round) =>
    steps.map((place) => start + round + place),
  )
  const distance = (place: number) => Math.abs(place - step)
  return around.reduce((best, place) => (distance(place) < distance(best) ? place : best)) * STEP
}

/** Lights that flash faster than the grid would all end up in the same spot, so they keep their own time. */
function startOf(time: number, length: number, { inTime, grid, shift }: Timing): number {
  if (!inTime || length < grid) return time
  return Math.round((time - shift) / grid) * grid + shift
}

/** Every other sixteenth note comes a little late, which makes a beat sway. */
export function swung(time: number, { swing, triplets }: Pick<Timing, 'swing' | 'triplets'>) {
  if (triplets) return inTriplets(time)
  const isOffbeat = Math.round(time / STEP) % 2 !== 0
  return isOffbeat ? time + swing * STEP : time
}

const BEAT_STEPS = 4
/** The first three sixteenths of a beat become its triplet, and the fourth a short note before the next beat. */
const TRIPLET = [0, 1 / 3, 2 / 3, 5 / 6]

function inTriplets(time: number): number {
  const step = Math.round(time / STEP)
  const beat = Math.floor(step / BEAT_STEPS)
  return (beat + TRIPLET[step - beat * BEAT_STEPS]!) * BEAT_STEPS * STEP
}

export function isLitAt(light: Flashing, timing: Timing, time: number): boolean {
  const { flashes } = patternIn(timing, light)
  const longest = Math.max(...flashes.map(({ duration }) => duration))
  return flashesBetween(light, timing, time - longest, time).some(
    (flash) => time < flash.time + flash.duration,
  )
}
