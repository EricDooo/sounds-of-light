import { SEAM, type Bounds, type Place } from '../geography.ts'

const DEGREES = Math.PI / 180
const KM_PER_DEGREE = 111.32
const NORTH_END = 82
const SOUTH_END = -64
const CLOSEST = 2600 // pixels for each degree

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
  /** The middle of the map, in degrees. The second one is stretched. */
  private x = 0
  private y = 0
  private scale = 1

  /** Shows a part of the world. */
  fit([west, south, east, north]: Bounds, { top, bottom, side }: Margins) {
    const [high, low] = [stretched(north), stretched(south)]
    // The map has no size yet while the page loads, or while its window is hidden.
    const width = Math.max(1, this.width - 2 * side)
    const height = Math.max(1, this.height - top - bottom)
    this.scale = Math.min(width / (east - west), height / (low - high))
    this.x = (west + east) / 2
    this.y = (high + low) / 2 - (top - bottom) / 2 / this.scale
    this.stayInTheWorld()
  }

  get pixelsPerDegree() {
    return this.scale
  }

  get bounds(): Bounds {
    const [west, north] = this.toPlace(0, 0)
    const [east, south] = this.toPlace(this.width, this.height)
    return [west, south, east, north]
  }

  toScreen([longitude, latitude]: Place): [x: number, y: number] {
    return this.toPixels(longitude, stretched(latitude))
  }

  /** The same for a latitude that is already stretched. */
  toPixels(longitude: number, stretchedLatitude: number): [x: number, y: number] {
    return [
      (longitude - this.x) * this.scale + this.width / 2,
      (stretchedLatitude - this.y) * this.scale + this.height / 2,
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

  move(dx: number, dy: number) {
    this.x -= dx / this.scale
    this.y -= dy / this.scale
    this.stayInTheWorld()
  }

  /** Zooms while the place under a point of the screen stays where it is. */
  zoom(factor: number, x = this.width / 2, y = this.height / 2) {
    const before = this.toPlace(x, y)
    this.scale *= factor
    this.stayInTheWorld()
    const [newX, newY] = this.toScreen(before)
    this.move(x - newX, y - newY)
  }

  /** Keeps the edges of the world out of the window. */
  private stayInTheWorld() {
    const [top, bottom] = [stretched(NORTH_END), stretched(SOUTH_END)]
    const widest = Math.max(this.width / 360, this.height / (bottom - top))
    this.scale = clamp(this.scale, widest, CLOSEST)
    const [halfWidth, halfHeight] = [this.width / 2 / this.scale, this.height / 2 / this.scale]
    this.x = clamp(this.x, SEAM + halfWidth, SEAM + 360 - halfWidth)
    this.y = clamp(this.y, top + halfHeight, bottom - halfHeight)
  }
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

export const stretched = (latitude: number) =>
  -Math.log(Math.tan(Math.PI / 4 + (latitude * DEGREES) / 2)) / DEGREES

const unstretched = (y: number) => (2 * Math.atan(Math.exp(-y * DEGREES)) - Math.PI / 2) / DEGREES
