import type { Look, Texture } from '../looks.ts'

interface Tile {
  width: number
  height: number
  draw(context: CanvasRenderingContext2D): void
}

const SHARPNESS = 2 // tiles are drawn larger than needed, for screens with many pixels

/** The small pictures that fill the land over and over. Their colour is already set when they are drawn. */
const TILES: Partial<Record<Texture, Tile>> = {
  bricks: {
    width: 28,
    height: 20,
    draw(context) {
      context.fillRect(0, 0, 28, 1.4)
      context.fillRect(0, 10, 28, 1.4)
      context.fillRect(6, 0, 1.4, 10)
      context.fillRect(20, 10, 1.4, 10)
    },
  },
  grain: {
    width: 64,
    height: 64,
    draw(context) {
      for (let i = 0; i < 90; i++) {
        const [x, y] = [(i * 37.7) % 64, (i * i * 7.3) % 64]
        context.globalAlpha = 0.25 + (i % 5) * 0.12
        context.fillRect(x, y, 1.3, 1.3)
      }
    },
  },
  dots: {
    width: 9,
    height: 9,
    draw(context) {
      context.arc(4.5, 4.5, 2, 0, 7)
      context.fill()
    },
  },
  hatching: {
    width: 10,
    height: 10,
    draw(context) {
      context.lineWidth = 2
      for (const x of [-10, 0, 10]) {
        context.moveTo(x - 1, 11)
        context.lineTo(x + 11, -1)
      }
      context.stroke()
    },
  },
  grid: {
    width: 34,
    height: 34,
    draw(context) {
      context.fillRect(0, 0, 34, 1)
      context.fillRect(0, 0, 1, 34)
    },
  },
  scratches: {
    width: 60,
    height: 48,
    draw(context) {
      for (let i = 0; i < 20; i++) {
        const [x, y] = [i * 3, (i * i * 11) % 48]
        const length = 8 + ((i * 7) % 20)
        context.fillRect(x, y, 0.9, length)
        context.fillRect(x, y - 48, 0.9, length)
      }
    },
  },
}

const ready = new Map<Look, CanvasPattern>()

/** Fills whatever is drawn next with the texture. `anchor` is a spot of the map, which the texture sticks to. */
export function textureOf(
  context: CanvasRenderingContext2D,
  look: Look,
  [x, y]: [number, number],
): CanvasPattern | null {
  const tile = TILES[look.texture]
  if (!tile) return null
  if (!ready.has(look)) ready.set(look, makePattern(context, tile, look.grain))
  const pattern = ready.get(look)!
  const corner = new DOMMatrix().translate(x % tile.width, y % tile.height)
  pattern.setTransform(corner.scale(1 / SHARPNESS))
  return pattern
}

function makePattern(context: CanvasRenderingContext2D, tile: Tile, colour: string): CanvasPattern {
  const picture = document.createElement('canvas')
  picture.width = tile.width * SHARPNESS
  picture.height = tile.height * SHARPNESS
  const brush = picture.getContext('2d')!
  brush.scale(SHARPNESS, SHARPNESS)
  brush.fillStyle = brush.strokeStyle = colour
  tile.draw(brush)
  return context.createPattern(picture, 'repeat')!
}
