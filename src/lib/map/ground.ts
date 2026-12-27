import { allLand } from '../lights/world.ts'
import type { Look } from '../looks.ts'
import { LABELS } from './colours.ts'
import { isUnderTitle } from './light-painter.ts'
import { landInView, prepareLand } from './land-painter.ts'
import { WATERS } from './seas.ts'
import { textureOf } from './textures.ts'
import type { View } from './view.ts'

const NARROW = 600 // pixels
/** From this many pixels for each degree, the shallows have their full width. */
const CLOSE = 90
/** With fewer than this, they can't be seen, and painting them around so much land takes long. */
const FAR = 30
/** How large the dots of an old game console are, in pixels. */
const GAME_DOT = 4

let shapes: ReturnType<typeof prepareLand> = []
let gameScreen: HTMLCanvasElement | null = null

/** Paints the sea, the land and the names of the waters. Only needed when the map moves or the genre changes. */
export function paintGround(
  context: CanvasRenderingContext2D,
  view: View,
  pixelRatio: number,
  look: Look,
) {
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  if (look.texture === 'pixels') paintInDots(context, view, look)
  else paintLand(context, view, look)
  nameTheWaters(context, view, look)
}

function paintLand(context: CanvasRenderingContext2D, view: View, look: Look) {
  const texture = textureOf(context, look, view.toScreen([0, 0]))
  context.fillStyle = look.sea
  context.fillRect(0, 0, view.width, view.height)
  if (texture && look.texture === 'grid') {
    context.globalAlpha = 0.45
    context.fillStyle = texture
    context.fillRect(0, 0, view.width, view.height)
    context.globalAlpha = 1
  }

  if (!shapes.length) shapes = prepareLand(allLand())
  const land = landInView(shapes, view)
  const closeness = Math.min(1, Math.max(0.15, view.pixelsPerDegree / CLOSE))
  context.lineJoin = 'round'
  for (const { width, colour } of view.pixelsPerDegree > FAR ? look.shallows : []) {
    context.lineWidth = width * closeness
    context.strokeStyle = colour
    context.stroke(land)
  }
  for (const filling of [look.land, texture]) {
    if (!filling) continue
    context.fillStyle = filling
    context.fill(land, 'evenodd') // an outline inside another one is a lake
  }
  context.lineWidth = Math.max(0.6, 1.4 * closeness)
  context.strokeStyle = look.shore
  context.stroke(land)
}

/** Paints a small picture and enlarges it without smoothing. */
function paintInDots(context: CanvasRenderingContext2D, view: View, look: Look) {
  gameScreen ??= document.createElement('canvas')
  gameScreen.width = Math.ceil(view.width / GAME_DOT)
  gameScreen.height = Math.ceil(view.height / GAME_DOT)
  const small = gameScreen.getContext('2d')!
  small.scale(1 / GAME_DOT, 1 / GAME_DOT)
  paintLand(small, view, look)
  context.imageSmoothingEnabled = false
  const [width, height] = [gameScreen.width * GAME_DOT, gameScreen.height * GAME_DOT]
  context.drawImage(gameScreen, 0, 0, width, height)
}

function nameTheWaters(context: CanvasRenderingContext2D, view: View, look: Look) {
  const isNarrow = view.width < NARROW
  context.fillStyle = look.soft
  context.globalAlpha = 0.75
  context.textAlign = 'center'
  context.font = `500 ${isNarrow ? 13 : 15}px ${LABELS}`
  for (const { name, longitude, latitude, from, to } of WATERS) {
    // A narrow window shows the same coast with fewer pixels, where the names would be in the way.
    const scale = view.pixelsPerDegree * (isNarrow ? 0.6 : 1)
    if (scale < from || scale > to) continue
    const [x, y] = view.toScreen([longitude, latitude])
    const left = x - context.measureText(name).width / 2
    if (!isUnderTitle(left, y)) context.fillText(name, x, y)
  }
  context.globalAlpha = 1
}
