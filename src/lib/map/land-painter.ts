import type { Land } from './land.ts'
import { stretched, type View } from './view.ts'

/** An outline that is ready to be drawn, with its latitudes stretched the way the map does it. */
interface Shape {
  points: Float64Array
  west: number
  east: number
  top: number
  bottom: number
}

/** Room around the window, in pixels, for the wide lines along the coast. */
const MARGIN = 40
/** Points closer together than this, in pixels, can't be told apart. Neither can islands smaller than this. */
const SAME_PIXEL = 1.6

const LEFT = 1
const RIGHT = 2
const ABOVE = 4
const BELOW = 8

export function prepareLand(land: Land): Shape[] {
  return land.map((outline) => {
    const points = Float64Array.from(outline, (value, i) => (i % 2 ? stretched(value) : value))
    const shape = { points, west: Infinity, east: -Infinity, top: Infinity, bottom: -Infinity }
    for (let i = 0; i < points.length; i += 2) {
      shape.west = Math.min(shape.west, points[i]!)
      shape.east = Math.max(shape.east, points[i]!)
      shape.top = Math.min(shape.top, points[i + 1]!)
      shape.bottom = Math.max(shape.bottom, points[i + 1]!)
    }
    return shape
  })
}

/** The land in the window. The world has far too many points to draw them all each time the map moves. */
export function landInView(shapes: Shape[], view: View): Path2D {
  const path = new Path2D()
  for (const shape of shapes) {
    const [left, top] = view.toPixels(shape.west, shape.top)
    const [right, bottom] = view.toPixels(shape.east, shape.bottom)
    const isTiny = right - left < SAME_PIXEL && bottom - top < SAME_PIXEL
    const isOutside = sideOf(view, left, top) & sideOf(view, right, bottom)
    if (!isTiny && !isOutside) trace(path, shape.points, view)
  }
  return path
}

/**
 * Draws one outline without the points nobody would miss. A stretch that stays on one side of the window, such as
 * everything to the left of it, becomes a straight line, which stays on that side too.
 */
function trace(path: Path2D, points: Float64Array, view: View) {
  let [lastX, lastY] = view.toPixels(points[0]!, points[1]!)
  let lastSide = sideOf(view, lastX, lastY)
  let isLastDrawn = true
  /** The sides that every point since the last drawn one has in common. */
  let commonSides = lastSide
  path.moveTo(lastX, lastY)

  for (let i = 2; i < points.length; i += 2) {
    const [x, y] = view.toPixels(points[i]!, points[i + 1]!)
    if (Math.abs(x - lastX) < SAME_PIXEL && Math.abs(y - lastY) < SAME_PIXEL) continue
    const side = sideOf(view, x, y)

    if (commonSides & side) {
      commonSides &= side
      isLastDrawn = false
    } else {
      if (!isLastDrawn) path.lineTo(lastX, lastY)
      commonSides = lastSide & side
      isLastDrawn = !commonSides
      if (isLastDrawn) {
        path.lineTo(x, y)
        commonSides = side
      }
    }
    ;[lastX, lastY, lastSide] = [x, y, side]
  }
  if (!isLastDrawn) path.lineTo(lastX, lastY)
  path.closePath()
}

/** Which sides of the window a point is outside of. 0 if it is in the window. */
const sideOf = (view: View, x: number, y: number) =>
  (x < -MARGIN ? LEFT : x > view.width + MARGIN ? RIGHT : 0) |
  (y < -MARGIN ? ABOVE : y > view.height + MARGIN ? BELOW : 0)
