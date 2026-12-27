export type Place = [longitude: number, latitude: number]

/** A part of the map, in degrees. */
export type Bounds = [west: number, south: number, east: number, north: number]

export const contains = ([west, south, east, north]: Bounds, [longitude, latitude]: Place) =>
  longitude > west && longitude < east && latitude > south && latitude < north

const DEGREES = Math.PI / 180
const KM_PER_DEGREE = 110.9

/** The map is cut here, in the Bering Strait, where no light stands. Longitudes run from here to 360 degrees further. */
export const SEAM = -169

/** The same longitude the way the map counts it: Samoa, at -172, is at 188. */
export const eastOfSeam = (longitude: number) =>
  longitude < SEAM ? longitude + 360 : longitude >= SEAM + 360 ? longitude - 360 : longitude

/** Exact enough for the size of a coast, where the curve of the earth hardly matters. */
export function distanceKm(a: Place, b: Place): number {
  const middle = ((a[1] + b[1]) / 2) * DEGREES
  const across = Math.abs(a[0] - b[0])
  const shortest = Math.min(across, 360 - across) // the short way around the world
  return Math.hypot(shortest * Math.cos(middle), a[1] - b[1]) * KM_PER_DEGREE
}

export function routeLength(route: Place[]): number {
  return route.slice(1).reduce((total, place, i) => total + distanceKm(route[i]!, place), 0)
}

/** The place after `km` along a route. */
export function placeAlong(route: Place[], km: number): Place {
  let left = km
  for (let i = 1; i < route.length; i++) {
    const [from, to] = [route[i - 1]!, route[i]!]
    const leg = distanceKm(from, to)
    if (left <= leg && leg > 0) return between(from, to, left / leg)
    left -= leg
  }
  return route.at(-1)!
}

/** The same route with fewer points, evenly spread, so that it fits in a link. */
export function simplifyRoute(route: Place[], points: number): Place[] {
  if (route.length <= points) return route
  const length = routeLength(route)
  return Array.from({ length: points }, (_, i) => placeAlong(route, (length * i) / (points - 1)))
}

const between = (a: Place, b: Place, part: number): Place => [
  a[0] + (b[0] - a[0]) * part,
  a[1] + (b[1] - a[1]) * part,
]
