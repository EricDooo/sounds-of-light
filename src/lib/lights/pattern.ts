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
