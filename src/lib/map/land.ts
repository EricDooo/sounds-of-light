import type { Place } from '../geography.ts'

/** The outlines of land: longitude, latitude, longitude, latitude and so on. One inside another is a lake. */
export type Land = number[][]

/** Outlines are stored in steps of this many degrees, each point as the way from the one before it. */
const STEP = 0.004

export function packLand(outlines: Place[][]): Land {
  return outlines.map((outline) => {
    let last = [0, 0]
    return outline.flatMap((point) => {
      const next = point.map((degrees) => Math.round(degrees / STEP))
      const way = [next[0]! - last[0]!, next[1]! - last[1]!]
      last = next
      return way
    })
  })
}

export function unpackLand(packed: Land): Land {
  return packed.map((ways) => {
    let [x, y] = [0, 0]
    const outline = new Array<number>(ways.length)
    for (let i = 0; i < ways.length; i += 2) {
      outline[i] = (x += ways[i]!) * STEP
      outline[i + 1] = (y += ways[i + 1]!) * STEP
    }
    return outline
  })
}

/** Counts how many outlines are crossed on the way east. Land has an odd number, and lakes and the sea an even one. */
export function isOnLand(land: Land, [x, y]: Place): boolean {
  let isInside = false
  for (const outline of land) {
    for (let i = 0, j = outline.length - 2; i < outline.length; j = i, i += 2) {
      const [x1, y1, x2, y2] = [outline[i]!, outline[i + 1]!, outline[j]!, outline[j + 1]!]
      if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) isInside = !isInside
    }
  }
  return isInside
}
