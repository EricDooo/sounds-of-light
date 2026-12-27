import type { Coast } from '../lights/coasts.ts'
import { LAND, SEA, SEA_NAME, SHALLOWS, SHORE } from './colours.ts'
import { stretchedOutline, type View } from './view.ts'

const NARROW = 600 // pixels

const outlines = new Map<string, Path2D>()

/** Paints the sea, the land and the names of the waters. Only needed when the map moves. */
export function paintGround(
  context: CanvasRenderingContext2D,
  view: View,
  coast: Coast,
  pixelRatio: number,
) {
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  context.fillStyle = SEA
  context.fillRect(0, 0, view.width, view.height)

  const land = outlines.get(coast.id) ?? stretchedOutline(coast.land)
  outlines.set(coast.id, land)
  const pixel = view.applyTo(context, pixelRatio)
  context.lineJoin = 'round'
  for (const { width, colour } of SHALLOWS) {
    context.lineWidth = width * pixel
    context.strokeStyle = colour
    context.stroke(land)
  }
  context.fillStyle = LAND
  context.fill(land)
  context.lineWidth = 1.2 * pixel
  context.strokeStyle = SHORE
  context.stroke(land)

  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  const isCrowded = view.width < NARROW && !view.isZoomedIn
  if (!isCrowded) nameTheWaters(context, view, coast)
}

function nameTheWaters(context: CanvasRenderingContext2D, view: View, coast: Coast) {
  context.fillStyle = SEA_NAME
  context.textAlign = 'center'
  context.font = `italic 500 ${view.width < NARROW ? 14 : 17}px 'Alegreya Sans', Candara, sans-serif`
  for (const [name, longitude, latitude] of coast.seas) {
    context.fillText(name, ...view.toScreen([longitude, latitude]))
  }
}
