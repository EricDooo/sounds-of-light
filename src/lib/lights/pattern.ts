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
}

interface Flashing {
  pattern: Pattern
  beatPattern: Pattern
  offset: number
}

/** Every flash that starts after `from`, up to and including `to`, with its place in the pattern. */
export function flashesBetween(light: Flashing, timing: Timing, from: number, to: number) {
  const { length, flashes } = timing.inTime ? light.beatPattern : light.pattern
  // Moving a flash onto the beat can bring it here from the round before or after.
  const firstRound = Math.floor((from + light.offset) / length) - 1
  const lastRound = Math.floor((to + light.offset) / length) + 1

  const found: { time: number; duration: number; index: number; isDash?: boolean }[] = []
  for (let round = firstRound; round <= lastRound; round++) {
    const start = startOf(round * length - light.offset, length, timing)
    flashes.forEach((flash, index) => {
      const time = timing.inTime ? swung(start + flash.start, timing.swing) : start + flash.start
      if (time > from && time <= to) found.push({ ...flash, time, index })
    })
  }
  return found
}

/** Lights that flash faster than the grid would all end up in the same spot, so they keep their own time. */
function startOf(time: number, length: number, { inTime, grid, shift }: Timing): number {
  if (!inTime || length < grid) return time
  return Math.round((time - shift) / grid) * grid + shift
}

/** Every other sixteenth note comes a little late, which makes a beat sway. */
export function swung(time: number, swing: number): number {
  const isOffbeat = Math.round(time / STEP) % 2 !== 0
  return isOffbeat ? time + swing * STEP : time
}

export function isLitAt(light: Flashing, timing: Timing, time: number): boolean {
  const { flashes } = timing.inTime ? light.beatPattern : light.pattern
  const longest = Math.max(...flashes.map(({ duration }) => duration))
  return flashesBetween(light, timing, time - longest, time).some(
    (flash) => time < flash.time + flash.duration,
  )
}
