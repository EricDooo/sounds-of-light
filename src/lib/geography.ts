export type Place = [longitude: number, latitude: number]

const DEGREES = Math.PI / 180
const KM_PER_DEGREE = 110.9

/** Close enough for the size of a coast, where the curve of the earth hardly matters. */
export function distanceKm(a: Place, b: Place): number {
  const middle = ((a[1] + b[1]) / 2) * DEGREES
  return Math.hypot((a[0] - b[0]) * Math.cos(middle), a[1] - b[1]) * KM_PER_DEGREE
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
