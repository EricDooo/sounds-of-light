import { allLand } from '../lights/world.ts'
import { LAND, SEA, SEA_NAME, SHALLOWS, SHORE } from './colours.ts'
import { landInView, prepareLand } from './land-painter.ts'
import { WATERS } from './seas.ts'
import type { View } from './view.ts'

const NARROW = 600 // pixels
/** From this many pixels for each degree, the shallows have their full width. */
const CLOSE = 90
/** With fewer than this, they can't be seen, and painting them around so much land takes long. */
const FAR = 30

let shapes: ReturnType<typeof prepareLand> = []

/** Paints the sea, the land and the names of the waters. Only needed when the map moves. */
export function paintGround(context: CanvasRenderingContext2D, view: View, pixelRatio: number) {
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  context.fillStyle = SEA
  context.fillRect(0, 0, view.width, view.height)

  if (!shapes.length) shapes = prepareLand(allLand())
  const land = landInView(shapes, view)
  const closeness = Math.min(1, Math.max(0.15, view.pixelsPerDegree / CLOSE))
  context.lineJoin = 'round'
  for (const { width, colour } of view.pixelsPerDegree > FAR ? SHALLOWS : []) {
    context.lineWidth = width * closeness
    context.strokeStyle = colour
    context.stroke(land)
  }
  context.fillStyle = LAND
  context.fill(land, 'evenodd') // an outline inside another one is a lake
  context.lineWidth = Math.max(0.6, 1.2 * closeness)
  context.strokeStyle = SHORE
  context.stroke(land)
  nameTheWaters(context, view)
}

function nameTheWaters(context: CanvasRenderingContext2D, view: View) {
  const isNarrow = view.width < NARROW
  context.fillStyle = SEA_NAME
  context.textAlign = 'center'
  context.font = `italic 500 ${isNarrow ? 14 : 17}px 'Alegreya Sans', Candara, sans-serif`
  for (const { name, longitude, latitude, from, to } of WATERS) {
    // A narrow window shows the same coast with fewer pixels, where the names would be in the way.
    const scale = view.pixelsPerDegree * (isNarrow ? 0.6 : 1)
    if (scale >= from && scale <= to) {
      context.fillText(name, ...view.toScreen([longitude, latitude]))
    }
  }
}
