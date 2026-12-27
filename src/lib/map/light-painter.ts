import type { Place } from '../geography.ts'
import type { Light } from '../lights/light.ts'
import { isLit, phaseAt } from '../lights/pattern.ts'
import { patternOf } from '../music/composer.ts'
import { hasOwnName } from '../song.ts'
import { ACCENT, colourOf, GLOW, INK } from './colours.ts'
import type { View } from './view.ts'

/** Everything that is on the map at one moment, apart from the ground. */
export interface Scene {
  lights: Light[]
  /** The lights that play, by their id. */
  playing: Set<string>
  /** Lights that play later in the song and are still dark. */
  waiting: Set<string>
  /** Light seconds since the song started. */
  time: number
  inTime: boolean
  /** From 0 to 1. */
  fog: number
  ring: { place: Place; radius: number } | null
  route: Place[] | null
  boat: Place | null
  /** The light under the mouse. */
  pointedAt: Light | null
}

/** How a light looks right now. It fades in fast and out slowly, which is also kinder to the eyes than hard flashes. */
interface Glow {
  strength: number
  wasLit: boolean
  flashedAt: number
}

const FADE_IN = 22 // per second
const FADE_OUT = 7
const RIPPLE = 900 // milliseconds
const OFF_SCREEN = 90 // pixels
const SMALLEST_RING = 9 // pixels
/** The title is in this corner, so names stay out of it. */
const TITLE = { width: 420, height: 92 }
/** The choice of coast and the zoom buttons are in the other one. */
const BUTTONS = { width: 100, height: 170 }

export class LightPainter {
  private glows = new Map<string, Glow>()
  private lastPaint = 0
  private isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches

  /** `now` is in milliseconds, as given by requestAnimationFrame. */
  paint(context: CanvasRenderingContext2D, view: View, scene: Scene, now: number) {
    const seconds = Math.min(0.1, (now - this.lastPaint) / 1000)
    this.lastPaint = now
    context.clearRect(0, 0, view.width, view.height)
    if (scene.route) paintRoute(context, view, scene.route)

    // The lights that play come last, so that they are never hidden by others.
    const lights = [...scene.lights].sort(
      (a, b) => Number(scene.playing.has(a.id)) - Number(scene.playing.has(b.id)),
    )
    context.globalCompositeOperation = 'lighter'
    for (const light of lights) this.paintGlow(context, view, scene, light, now, seconds)
    context.globalCompositeOperation = 'source-over'
    if (scene.fog) paintFog(context, view, scene.fog)
    for (const light of lights) this.paintDot(context, view, scene, light, now)
    context.globalAlpha = 1

    if (scene.ring) paintRing(context, view, scene.ring)
    if (scene.boat) paintBoat(context, view.toScreen(scene.boat))
    paintNames(context, view, scene)
  }

  private paintGlow(
    context: CanvasRenderingContext2D,
    view: View,
    scene: Scene,
    light: Light,
    now: number,
    seconds: number,
  ) {
    const glow = this.glowOf(light)
    const pattern = patternOf(light, scene.inTime)
    const isWaiting = scene.waiting.has(light.id)
    const lit = !isWaiting && isLit(pattern, phaseAt(pattern, light.offset, scene.time))
    if (lit && !glow.wasLit) glow.flashedAt = now
    glow.wasLit = lit

    const goal = isWaiting ? 0 : this.isCalm ? 0.5 : Number(lit)
    const speed = goal > glow.strength ? FADE_IN : FADE_OUT
    glow.strength += (goal - glow.strength) * Math.min(1, seconds * speed)
    if (glow.strength < 0.02) return

    const [x, y] = view.toScreen([light.longitude, light.latitude])
    if (!isOnScreen(view, x, y)) return
    const plays = scene.playing.has(light.id)
    const reach = light.reach * view.pixelsPerKm(light.latitude) * (plays ? 1 : 0.55)
    const radius = Math.max(plays ? 20 : 11, reach) * (1 + scene.fog * 0.4)
    context.globalAlpha = glow.strength * (plays ? 1 : 0.42)
    context.drawImage(glowPicture(light.colour), x - radius, y - radius, radius * 2, radius * 2)
  }

  private paintDot(
    context: CanvasRenderingContext2D,
    view: View,
    scene: Scene,
    light: Light,
    now: number,
  ) {
    const [x, y] = view.toScreen([light.longitude, light.latitude])
    if (!isOnScreen(view, x, y)) return
    const plays = scene.playing.has(light.id)
    context.fillStyle = context.strokeStyle = colourOf(light)
    context.globalAlpha = plays ? 1 : 0.55
    context.beginPath()
    if (light.kind === 'airport') diamond(context, x, y, plays ? 5.5 : 3.6)
    else context.arc(x, y, plays ? 3.4 : 1.8, 0, 7)
    context.fill()

    const age = (now - this.glowOf(light).flashedAt) / RIPPLE
    if (!plays || this.isCalm || age > 1) return
    context.globalAlpha = (1 - age) * 0.8
    context.lineWidth = 1.6
    context.beginPath()
    context.arc(x, y, 5 + age * 24, 0, 7)
    context.stroke()
  }

  private glowOf(light: Light): Glow {
    let glow = this.glows.get(light.id)
    if (!glow) {
      glow = { strength: 0, wasLit: false, flashedAt: -RIPPLE * 2 }
      this.glows.set(light.id, glow)
    }
    return glow
  }
}

const isOnScreen = (view: View, x: number, y: number) =>
  x > -OFF_SCREEN && y > -OFF_SCREEN && x < view.width + OFF_SCREEN && y < view.height + OFF_SCREEN

const pictures = new Map<string, HTMLCanvasElement>()

/** The glow of a light, painted once for each colour. */
function glowPicture(colour: Light['colour']): HTMLCanvasElement {
  const ready = pictures.get(colour)
  if (ready) return ready

  const size = 128
  const picture = document.createElement('canvas')
  picture.width = picture.height = size
  const context = picture.getContext('2d')!
  const middle = size / 2
  const gradient = context.createRadialGradient(middle, middle, 0, middle, middle, middle)
  const stops: [number, number][] = [
    [0, 0.95],
    [0.1, 0.62],
    [0.38, 0.22],
    [1, 0],
  ]
  for (const [at, strength] of stops) {
    gradient.addColorStop(at, `rgba(${GLOW[colour]}, ${strength})`)
  }
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)
  pictures.set(colour, picture)
  return picture
}

function paintFog(context: CanvasRenderingContext2D, view: View, fog: number) {
  context.globalAlpha = fog * 0.3
  context.fillStyle = '#9fbfba'
  context.fillRect(0, 0, view.width, view.height)
  context.globalAlpha = 1
}

function paintRoute(context: CanvasRenderingContext2D, view: View, route: Place[]) {
  context.beginPath()
  for (const place of route) context.lineTo(...view.toScreen(place))
  context.setLineDash([7, 6])
  context.lineWidth = 2
  context.lineCap = 'round'
  context.strokeStyle = ACCENT
  context.stroke()
  context.setLineDash([])
}

function paintRing(
  context: CanvasRenderingContext2D,
  view: View,
  { place, radius }: NonNullable<Scene['ring']>,
) {
  context.beginPath()
  const size = Math.max(SMALLEST_RING, radius * view.pixelsPerKm(place[1]))
  context.arc(...view.toScreen(place), size, 0, 7)
  context.lineWidth = 2.5
  context.strokeStyle = ACCENT
  context.stroke()
}

function paintBoat(context: CanvasRenderingContext2D, [x, y]: [number, number]) {
  context.fillStyle = INK
  context.beginPath()
  context.moveTo(x - 11, y + 2) // the hull
  context.lineTo(x + 11, y + 2)
  context.lineTo(x + 6, y + 9)
  context.lineTo(x - 7, y + 9)
  context.closePath()
  context.moveTo(x - 1, y - 1) // the sail
  context.lineTo(x - 1, y - 15)
  context.lineTo(x + 9, y - 1)
  context.closePath()
  context.fill()
}

function diamond(context: CanvasRenderingContext2D, x: number, y: number, size: number) {
  context.moveTo(x, y - size)
  context.lineTo(x + size, y)
  context.lineTo(x, y + size)
  context.lineTo(x - size, y)
  context.closePath()
}

/** Names the lights that play, as far as there is room. */
function paintNames(context: CanvasRenderingContext2D, view: View, scene: Scene) {
  context.font = "700 14px 'Alegreya Sans', Candara, sans-serif"
  context.textAlign = 'left'
  context.textBaseline = 'middle'
  context.lineJoin = 'round'
  const playing = scene.lights.filter((light) => scene.playing.has(light.id))
  const { pointedAt } = scene
  const named = pointedAt ? [pointedAt, ...playing.filter((light) => light !== pointedAt)] : playing

  const taken: { left: number; right: number; y: number }[] = []
  for (const light of named) {
    if (!hasOwnName(light) && light !== pointedAt) continue
    const [x, y] = view.toScreen([light.longitude, light.latitude])
    const width = context.measureText(light.name).width
    const edge = view.width - (y < BUTTONS.height ? BUTTONS.width : 5)
    const fitsRight = x + 9 + width < edge
    const left = fitsRight ? x + 9 : x - 9 - width
    const label = { left, right: left + width, y }

    const isUnderTitle = y < TITLE.height && left < TITLE.width
    const overlaps = taken.some(
      (other) =>
        label.left < other.right + 4 && label.right > other.left - 4 && Math.abs(y - other.y) < 16,
    )
    if (isUnderTitle || overlaps) continue
    taken.push(label)
    context.lineWidth = 4
    context.strokeStyle = 'rgba(4, 31, 34, 0.8)'
    context.strokeText(light.name, left, y)
    context.fillStyle = INK
    context.fillText(light.name, left, y)
  }
}
