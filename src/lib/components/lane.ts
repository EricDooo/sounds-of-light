import type { Light } from '../lights/light.ts'
import { flashesBetween, type Timing } from '../lights/pattern.ts'
import { BAR } from '../music/harmony.ts'

/** How much of the song a lane shows, before and after now, in light seconds. */
const PAST = 3
const AHEAD = 13

const HEIGHT = 10 // of a flash, in pixels

interface Colours {
  light: string
  line: string
  now: string
}

/** Draws the flashes of a light on their way to the line where they are heard. All lanes share that line. */
export function drawLane(
  context: CanvasRenderingContext2D,
  { width, height }: { width: number; height: number },
  light: Light,
  timing: Timing,
  now: number,
  colours: Colours,
) {
  context.clearRect(0, 0, width, height)
  const scale = width / (PAST + AHEAD)
  const xOf = (time: number) => (time - now + PAST) * scale

  context.fillStyle = colours.line
  const firstBar = Math.ceil((now - PAST) / BAR) * BAR
  for (let bar = firstBar; bar < now + AHEAD; bar += BAR) context.fillRect(xOf(bar), 0, 1, height)

  const top = height - HEIGHT - 6
  context.fillStyle = colours.light
  const longest = Math.max(...light.pattern.flashes.map(({ duration }) => duration)) + 1
  for (const { time, duration } of flashesBetween(
    light,
    timing,
    now - PAST - longest,
    now + AHEAD,
  )) {
    const isOver = time + duration < now
    const isOn = !isOver && time <= now
    context.globalAlpha = isOn ? 1 : isOver ? 0.25 : 0.62
    const grown = isOn ? 3 : 0
    const length = Math.max(3, duration * scale - 1.5)
    context.fillRect(xOf(time), top - grown, length, HEIGHT + 2 * grown)
  }
  context.globalAlpha = 1

  context.fillStyle = colours.now
  context.fillRect(PAST * scale - 1, 0, 2, height)
}
