import { isOnLand } from '../src/lib/map/land.ts'
import { eastOfSeam } from '../src/lib/geography.ts'
import { countryTopology, lakeShapes, landTopology } from './downloads.ts'

type Point = [longitude: number, latitude: number]
type Outline = Point[]

/** The map ends here, since there are no lights further south or north. */
const SOUTH = -75
const NORTH = 84
/** Points that change a coastline by less than this, in degrees, are left out. About 700 metres. */
const DETAIL = 0.007

interface Topology {
  transform: { scale: Point; translate: Point }
  arcs: Point[][]
  objects: Record<string, { geometries: Geometry[] }>
}

interface Geometry {
  type: string
  arcs: number[][] | number[][][]
  properties?: { name: string }
}

/** The outlines of all land, with holes for the lakes that have lights. An outline inside another one is a hole. */
export async function landOutlines(lights: Point[]): Promise<Outline[]> {
  const land = readTopology(await landTopology(), 'land').flatMap(({ polygons }) => polygons.flat())
  const seas = await lakesWith(lights)
  return [...land, ...seas].map(tidy).filter((outline) => outline.length > 3)
}

async function lakesWith(lights: Point[]): Promise<Outline[]> {
  const { features } = JSON.parse(await lakeShapes()) as {
    features: { geometry: { type: string; coordinates: Outline[] | Outline[][] } }[]
  }
  const near = 0.02 // degrees: lights stand on the shore, not in the water
  return features
    .flatMap(({ geometry }) =>
      geometry.type === 'Polygon'
        ? [geometry.coordinates as Outline[]]
        : (geometry.coordinates as Outline[][]),
    )
    .filter((lake) => {
      const [west, south, east, north] = boundsOf(lake[0]!)
      return lights.some(
        ([x, y]) =>
          x > west - near &&
          x < east + near &&
          y > south - near &&
          y < north + near &&
          (isInside(lake[0]!, [x, y]) ||
            lake[0]!.some((p) => Math.hypot(p[0] - x, p[1] - y) < near)),
      )
    })
    .flat()
}

export interface Country {
  name: string
  polygons: Outline[][]
}

/** Finds the country that a place is in, or the nearest one for places at sea. */
export async function countryFinder(): Promise<(place: Point) => string> {
  const countries = readTopology(await countryTopology(), 'countries').map((country) => {
    const outlines = country.polygons.map((rings) => onItsSide(rings[0]!))
    return {
      name: country.name,
      points: outlines.flat(),
      polygons: outlines.map((outline) => ({ outline, bounds: boundsOf(outline) })),
    }
  })
  return (place) => {
    const [x, y] = place
    const holds = ({ outline, bounds }: { outline: Outline; bounds: number[] }) =>
      x > bounds[0]! &&
      x < bounds[2]! &&
      y > bounds[1]! &&
      y < bounds[3]! &&
      isInside(outline, place)
    const around = countries.find((country) => country.polygons.some(holds))
    if (around) return around.name

    const narrowing = Math.cos((y * Math.PI) / 180) ** 2
    let [nearest, closest] = ['', Infinity]
    for (const { name, points } of countries) {
      for (const point of points) {
        const across = Math.abs(point[0] - x)
        const distance = Math.min(across, 360 - across) ** 2 * narrowing + (point[1] - y) ** 2
        if (distance < closest) [nearest, closest] = [name, distance]
      }
    }
    return nearest
  }
}

const isInside = (outline: Outline, place: Point) => isOnLand([outline.flat()], place)

function readTopology(text: string, layer: string): Country[] {
  const { transform, arcs, objects }: Topology = JSON.parse(text)
  const lines = arcs.map((arc) => {
    let [x, y] = [0, 0]
    return arc.map(([dx, dy]): Point => {
      x += dx
      y += dy
      return [
        x * transform.scale[0] + transform.translate[0],
        y * transform.scale[1] + transform.translate[1],
      ]
    })
  })
  // A negative number means that the line is followed backwards.
  const line = (index: number) => (index < 0 ? [...lines[~index]!].reverse() : lines[index]!)
  const outline = (indices: number[]) =>
    indices.flatMap((index, i) => (i ? line(index).slice(1) : line(index)))

  return objects[layer]!.geometries.map(({ type, arcs, properties }) => {
    const polygons = (type === 'MultiPolygon' ? arcs : [arcs]) as number[][][]
    return {
      name: properties?.name ?? '',
      polygons: polygons.map((rings) => rings.map(outline)),
    }
  })
}

/** Cuts off the poles and leaves out needless points. */
function tidy(outline: Outline): Outline {
  const line = onItsSide(outline).map(([x, y]): Point => [x, Math.min(NORTH, Math.max(SOUTH, y))])
  const halfway = line.length >> 1 // a closed line can't be simplified as one, since it has no ends
  return [...simplify(line.slice(0, halfway + 1)).slice(0, -1), ...simplify(line.slice(halfway))]
}

/** Moves an outline to the side of the map that most of it belongs to. */
function onItsSide(original: Outline): Outline {
  const outline = acrossTheDateLine(original)
  const [west, , east] = boundsOf(outline)
  const middle = (west + east) / 2
  const shift = eastOfSeam(middle) - middle
  return outline.map(([x, y]) => [x + shift, y])
}

/** Russia and Fiji go on at -180 after 180. Counting on from there keeps their outlines in one piece. */
function acrossTheDateLine(outline: Outline): Outline {
  let turns = 0
  return outline.map(([x, y], i) => {
    const step = i ? x - outline[i - 1]![0] : 0
    if (step > 180) turns--
    if (step < -180) turns++
    return [x + turns * 360, y]
  })
}

/** Keeps the point furthest from the straight line between the ends, and does the same with both halves. */
function simplify(line: Outline): Outline {
  const keep = new Set([0, line.length - 1])
  const parts: [number, number][] = [[0, line.length - 1]]
  while (parts.length) {
    const [first, last] = parts.pop()!
    let [furthest, distance] = [0, DETAIL]
    for (let i = first + 1; i < last; i++) {
      const away = distanceToLine(line[i]!, line[first]!, line[last]!)
      if (away > distance) [furthest, distance] = [i, away]
    }
    if (!furthest) continue
    keep.add(furthest)
    parts.push([first, furthest], [furthest, last])
  }
  return line.filter((_, i) => keep.has(i))
}

function distanceToLine([x, y]: Point, [x1, y1]: Point, [x2, y2]: Point): number {
  const narrowing = Math.cos((y * Math.PI) / 180)
  const [dx, dy] = [(x2 - x1) * narrowing, y2 - y1]
  const [px, py] = [(x - x1) * narrowing, y - y1]
  const along = Math.min(1, Math.max(0, (px * dx + py * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(px - along * dx, py - along * dy)
}

function boundsOf(outline: Outline): [number, number, number, number] {
  const bounds: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const [x, y] of outline) {
    bounds[0] = Math.min(bounds[0], x)
    bounds[1] = Math.min(bounds[1], y)
    bounds[2] = Math.max(bounds[2], x)
    bounds[3] = Math.max(bounds[3], y)
  }
  return bounds
}
