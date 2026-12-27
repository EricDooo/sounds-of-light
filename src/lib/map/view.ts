import type { Place } from '../geography.ts'
import type { Bounds } from '../lights/coasts.ts'

const DEGREES = Math.PI / 180
const KM_PER_DEGREE = 111.32
const DEEPEST_ZOOM = 22 // times closer than the whole coast

/** Room to leave around a coast, in pixels. */
export interface Margins {
  top: number
  bottom: number
  side: number
}

/** Which part of the world the map shows. Places are stretched towards the poles, as on a sea chart (Mercator). */
export class View {
  width = 1
  height = 1
  /** The middle of the map, and how many pixels a degree of longitude takes. */
  private x = 0
  private y = 0
  private scale = 1
  private widest = 1

  /** Shows a whole coast. */
  fit([west, south, east, north]: Bounds, { top, bottom, side }: Margins) {
    const [high, low] = [stretched(north), stretched(south)]
    // The map has no size yet while the page loads, or while its window is hidden.
    const width = Math.max(1, this.width - 2 * side)
    const height = Math.max(1, this.height - top - bottom)
    this.scale = Math.min(width / (east - west), height / (low - high))
    this.widest = this.scale * 0.8
    this.x = (west + east) / 2
    this.y = (high + low) / 2 - (top - bottom) / 2 / this.scale
  }

  toScreen([longitude, latitude]: Place): [x: number, y: number] {
    return [
      (longitude - this.x) * this.scale + this.width / 2,
      (stretched(latitude) - this.y) * this.scale + this.height / 2,
    ]
  }

  toPlace(x: number, y: number): Place {
    const longitude = (x - this.width / 2) / this.scale + this.x
    const latitude = (y - this.height / 2) / this.scale + this.y
    return [longitude, unstretched(latitude)]
  }

  pixelsPerKm(latitude: number): number {
    return this.scale / (KM_PER_DEGREE * Math.cos(latitude * DEGREES))
  }

  get isZoomedIn() {
    return this.scale > this.widest * 2
  }

  move(dx: number, dy: number) {
    this.x -= dx / this.scale
    this.y -= dy / this.scale
  }

  /** Zooms while the place under a point of the screen stays where it is. */
  zoom(factor: number, x = this.width / 2, y = this.height / 2) {
    const before = this.toPlace(x, y)
    this.scale = Math.min(this.widest * DEEPEST_ZOOM, Math.max(this.widest, this.scale * factor))
    const [newX, newY] = this.toScreen(before)
    this.move(x - newX, y - newY)
  }

  /** Lets a canvas draw in degrees: outlines from `stretchedOutline` then land in the right spot. */
  applyTo(context: CanvasRenderingContext2D, pixelRatio: number) {
    const scale = this.scale * pixelRatio
    context.setTransform(
      scale,
      0,
      0,
      scale,
      pixelRatio * (this.width / 2 - this.x * this.scale),
      pixelRatio * (this.height / 2 - this.y * this.scale),
    )
    return 1 / this.scale // the width of a pixel
  }
}

/** A shape on the map, drawn once and then only moved and scaled. */
export function stretchedOutline(outlines: number[][]): Path2D {
  const path = new Path2D()
  for (const outline of outlines) {
    for (let i = 0; i < outline.length; i += 2) {
      const [x, y] = [outline[i]!, stretched(outline[i + 1]!)]
      if (i) path.lineTo(x, y)
      else path.moveTo(x, y)
    }
    path.closePath()
  }
  return path
}

const stretched = (latitude: number) =>
  -Math.log(Math.tan(Math.PI / 4 + (latitude * DEGREES) / 2)) / DEGREES

const unstretched = (y: number) => (2 * Math.atan(Math.exp(-y * DEGREES)) - Math.PI / 2) / DEGREES
