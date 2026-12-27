import { describe, expect, test } from 'bun:test'
import { distanceKm, placeAlong, routeLength, type Bounds } from '../src/lib/geography.ts'
import { allLand, lightsAround } from '../src/lib/lights/world.ts'
import { landInView, prepareLand } from '../src/lib/map/land-painter.ts'
import { isOnLand } from '../src/lib/map/land.ts'
import { View } from '../src/lib/map/view.ts'
import { DESTINATIONS, viewOf, WHOLE_WORLD, type Destination } from '../src/lib/places.ts'
import './open-world.ts'

const MARGINS = { top: 24, bottom: 8, side: 10 }
const COASTS = Object.entries<Destination>(DESTINATIONS)

/** Only the land that reaches into a part of the map, since looking through all of it takes long. */
function landIn([west, south, east, north]: Bounds): number[][] {
  return allLand().filter((outline) => {
    const isWithin = (axis: 0 | 1, low: number, high: number) => {
      const along = outline.filter((_, i) => i % 2 === axis)
      return along.some((value) => value > low) && along.some((value) => value < high)
    }
    return isWithin(0, west, east) && isWithin(1, south, north)
  })
}

function viewOn(bounds: Bounds, width = 900, height = 700): View {
  const view = new View()
  view.width = width
  view.height = height
  view.fit(bounds, MARGINS)
  return view
}

describe('the view', () => {
  test.each(COASTS)('%s fits in the window', (_, { bounds }) => {
    const [west, south, east, north] = bounds
    const view = viewOn(bounds)
    const [left, top] = view.toScreen([west, north])
    const [right, bottom] = view.toScreen([east, south])
    expect(left).toBeGreaterThanOrEqual(MARGINS.side - 0.01)
    expect(top).toBeGreaterThanOrEqual(MARGINS.top - 0.01)
    expect(right).toBeLessThanOrEqual(900 - MARGINS.side + 0.01)
    expect(bottom).toBeLessThanOrEqual(700 - MARGINS.bottom + 0.01)
  })

  test('a map without a size yet can still be drawn', () => {
    expect(viewOn(DESTINATIONS.scotland.bounds as Bounds, 0, 0).pixelsPerKm(56)).toBeGreaterThan(0)
  })

  test('zooming keeps the place under the mouse where it is', () => {
    const view = viewOn(DESTINATIONS.scotland.bounds as Bounds)
    const before = view.toPlace(200, 300)
    view.zoom(3, 200, 300)
    const [x, y] = view.toScreen(before)
    expect(x).toBeCloseTo(200)
    expect(y).toBeCloseTo(300)
  })

  test.each([
    [900, 700],
    [2560, 1300],
    [390, 390],
  ])('the edge of the world stays out of a window of %d by %d', (width, height) => {
    const view = viewOn(WHOLE_WORLD, width, height)
    for (const [dx, dy] of [
      [9000, 9000],
      [-9000, -9000],
    ] as const) {
      view.zoom(0.1)
      view.move(dx, dy)
      const [west, south, east, north] = view.bounds
      expect(west).toBeGreaterThanOrEqual(-169.001)
      expect(east).toBeLessThanOrEqual(191.001)
      expect(south).toBeGreaterThanOrEqual(-64.001)
      expect(north).toBeLessThanOrEqual(82.001)
    }
  })
})

describe('land', () => {
  test.each([
    ['Paris', 2.35, 48.86, true],
    ['Glasgow', -4.25, 55.86, true],
    ['the middle of the Atlantic', -35, 40, false],
    ['Lake Michigan', -87, 43.5, false],
    ['Lake Superior', -87.5, 47.7, false],
    ['the Caspian Sea', 51, 41, false],
    ['the far east of Russia', -172 + 360, 66.2, true],
  ])('%s', (_, longitude, latitude, expected) => {
    expect(isOnLand(allLand(), [longitude, latitude])).toBe(expected)
  })

  test('no outline jumps from one side of the world to the other', () => {
    const jumps = allLand().flatMap((outline) =>
      outline.flatMap((longitude, i) => {
        const latitude = outline[i + 1]!
        const isAntarctica = latitude < -70 // cut off in a straight line, below the edge of the map
        if (i % 2 || i < 2 || isAntarctica) return []
        return Math.abs(longitude - outline[i - 2]!) > 20 ? [[longitude, latitude]] : []
      }),
    )
    expect(jumps).toEqual([])
  })

  test('leaving out land beside the window changes nothing in it', () => {
    /** Remembers the outlines that would be painted. */
    class Outlines {
      list: number[][] = []
      moveTo = (x: number, y: number) => void this.list.push([x, y])
      lineTo = (x: number, y: number) => void this.list.at(-1)!.push(x, y)
      closePath() {}
    }
    globalThis.Path2D = Outlines as unknown as typeof Path2D

    const shapes = prepareLand(allLand())
    const views = COASTS.map(([, { bounds }]) => viewOn(bounds))
    for (const [longitude, latitude] of [
      [2, 49],
      [140, 37],
      [-75, 40],
    ] as const) {
      const close = viewOn(viewOf([[longitude, latitude]]))
      close.zoom(4)
      views.push(close)
    }
    let [points, different] = [0, 0]
    for (const view of views) {
      const land = landIn(view.bounds)
      const painted = (landInView(shapes, view) as unknown as Outlines).list
      for (let x = 15; x < 900; x += 97) {
        for (let y = 15; y < 700; y += 97) {
          points++
          if (isOnLand(painted, [x, y]) !== isOnLand(land, view.toPlace(x, y))) different++
        }
      }
    }
    expect(points).toBeGreaterThan(900)
    expect(different / points).toBeLessThan(0.004) // points right on a shore can fall either way
  }, 20_000) // well under a second, unless the computer is busy
})

describe.each(COASTS)('%s', (_, { bounds, start, route }) => {
  test('has lights where the ring starts', () => {
    const [west, south, east, north] = bounds
    expect(start[0]).toBeWithin(west, east)
    expect(start[1]).toBeWithin(south, north)
    expect(lightsAround(start, 60).length).toBeGreaterThan(5)
  })

  test('has a boat trip over water, past lights', () => {
    const length = routeLength(route)
    const stops = Array.from({ length: 120 }, (_, i) => placeAlong(route, (length * i) / 119))
    const land = landIn(bounds)
    const ashore = stops.filter((place) => isOnLand(land, place))
    const silent = stops.filter((place) => !lightsAround(place, 60).length)
    expect(ashore.length).toBeLessThan(6) // small islands in narrow waters
    expect(silent.length).toBeLessThan(12)
  })
})

test('distances go the short way around the world', () => {
  expect(distanceKm([179, 0], [-179, 0])).toBeCloseTo(2 * 110.9)
  expect(distanceKm([-169, 60], [191, 60])).toBeCloseTo(0)
})
