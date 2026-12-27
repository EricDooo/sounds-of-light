import { contains, type Bounds, type Place } from './geography.ts'

/** A coast to go to from the menu. */
export interface Destination {
  name: string
  /** What the map shows. */
  bounds: Bounds
  /** Where the listening ring starts. */
  start: Place
  /** A boat trip to begin with. */
  route: Place[]
}

export type DestinationId = keyof typeof DESTINATIONS

export const DESTINATIONS = {
  scotland: {
    name: 'Scotland',
    bounds: [-7.75, 55.2, -1.6, 59.06],
    start: [-6.05, 56.55],
    route: [
      [-6.1, 55.38],
      [-6.75, 55.62],
      [-6.8, 56.1],
      [-6.75, 56.75],
      [-6.95, 57.3],
      [-6.75, 57.62],
      [-6.05, 58.0],
      [-5.45, 58.45],
      [-4.9, 58.72],
      [-3.9, 58.7],
      [-3.15, 58.68],
      [-2.75, 58.35],
    ],
  },
  brittany: {
    name: 'Brittany',
    bounds: [-5.45, 47.2, -1.8, 49.0],
    start: [-4.75, 48.33],
    route: [
      [-2.2, 48.8],
      [-2.9, 48.98],
      [-3.7, 48.88],
      [-4.5, 48.8],
      [-5.0, 48.62],
      [-5.0, 48.2],
      [-4.85, 47.98],
      [-4.55, 47.72],
      [-3.9, 47.62],
      [-3.4, 47.45],
      [-2.85, 47.25],
    ],
  },
  galicia: {
    name: 'Galicia',
    bounds: [-10.2, 41.6, -4.9, 44.3],
    start: [-9.11, 42.44],
    route: [
      [-9.11, 41.91],
      [-9.25, 42.78],
      [-9.35, 43.07],
      [-8.72, 43.5],
      [-7.71, 43.84],
      [-5.3, 43.74],
    ],
  },
  norway: {
    name: 'Norway',
    bounds: [3.2, 57.8, 11.8, 64.2],
    start: [4.84, 60.38],
    route: [
      [4.98, 58.64],
      [4.84, 60.38],
      [4.55, 61.18],
      [4.84, 61.98],
      [5.42, 62.49],
      [7.53, 63.22],
      [8.04, 63.58],
    ],
  },
  stockholm: {
    name: 'Stockholm Archipelago',
    bounds: [16.5, 57.9, 24.2, 60.9],
    start: [19.13, 59.38],
    route: [
      [18.21, 58.41],
      [19.75, 59.8],
      [22.41, 59.66],
    ],
  },
  croatia: {
    name: 'Croatia',
    bounds: [12.6, 42.1, 18.9, 45.8],
    start: [14.23, 44.63],
    route: [
      [13.37, 44.92],
      [14.35, 44.52],
      [15.21, 43.83],
      [16.98, 42.63],
      [17.9, 42.57],
    ],
  },
  greece: {
    name: 'Greek Islands',
    bounds: [22.6, 35.0, 28.6, 40.3],
    start: [24.97, 37.32],
    route: [
      [23.61, 37.48],
      [24.43, 37.75],
      [24.92, 37.32],
      [26.39, 37.05],
      [27.05, 36.61],
    ],
  },
  korea: {
    name: 'South Korea',
    bounds: [124.8, 32.9, 130.6, 37.9],
    start: [128.02, 34.59],
    route: [
      [125.9, 36.61],
      [126.05, 36.02],
      [125.9, 34.89],
      [125.86, 34.64],
      [126.05, 34.2],
      [126.69, 34.05],
      [128.36, 34.64],
      [128.8, 34.74],
      [129.68, 35.62],
    ],
  },
  japan: {
    name: 'Seto Inland Sea',
    bounds: [130.4, 32.5, 135.9, 35.6],
    start: [134.87, 34.58],
    route: [
      [131.25, 33.91],
      [132.31, 33.73],
      [132.95, 34.17],
      [133.95, 34.41],
      [134.53, 34.37],
      [134.75, 34.17],
      [134.99, 34.27],
      [135.19, 34.51],
    ],
  },
  newzealand: {
    name: 'New Zealand',
    bounds: [166, -47.4, 179, -34.0],
    start: [174.46, -40.98],
    route: [
      [172.5, -34.3],
      [173.2, -34.25],
      [174.45, -35],
      [174.85, -35.75],
      [175.22, -36.36],
      [175.75, -36.4],
      [176.05, -36.75],
      [176.5, -37.45],
    ],
  },
  novascotia: {
    name: 'Maine and Nova Scotia',
    bounds: [-71.5, 42.4, -59.4, 47.4],
    start: [-65.94, 43.44],
    route: [
      [-70.02, 43.44],
      [-66.94, 44.31],
      [-66.5, 43.3],
      [-65.5, 43.22],
      [-63.09, 44.53],
      [-60.22, 45.41],
      [-59.75, 45.9],
    ],
  },
  brazil: {
    name: 'Rio de Janeiro',
    bounds: [-49.5, -27.2, -38.8, -19.6],
    start: [-45.79, -24.05],
    route: [
      [-48.17, -26.29],
      [-47.75, -25.31],
      [-45.65, -24.05],
      [-44.95, -23.91],
      [-43.27, -23.21],
      [-41.73, -22.93],
      [-40.75, -21.81],
      [-40.05, -20.55],
    ],
  },
} satisfies Record<string, Destination>

export const WHOLE_WORLD: Bounds = [-169, -58, 191, 78]

export const isDestination = (id: string): id is DestinationId => Object.hasOwn(DESTINATIONS, id)

/** A part of the map that shows all of these places: one of the coasts above if they fit in it, or a box around them. */
export function viewOf(places: Place[]): Bounds {
  const coast = Object.values<Destination>(DESTINATIONS).find(({ bounds }) =>
    places.every((place) => contains(bounds, place)),
  )
  if (coast) return coast.bounds

  const longitudes = places.map(([longitude]) => longitude)
  const latitudes = places.map(([, latitude]) => latitude)
  const [west, east] = [Math.min(...longitudes), Math.max(...longitudes)]
  const [south, north] = [Math.min(...latitudes), Math.max(...latitudes)]
  const margin = Math.max(1.8, (north - south) * 0.12, (east - west) * 0.08) // degrees
  return [west - margin, south - margin, east + margin, north + margin]
}
