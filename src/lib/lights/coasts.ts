import brittany from '../data/brittany.json'
import scotland from '../data/scotland.json'
import type { CoastFile } from './coast-file.ts'
import { airport, lighthouse, type Light } from './light.ts'

/** West, south, east and north, in degrees. */
export type Bounds = [west: number, south: number, east: number, north: number]

export interface Coast {
  id: CoastId
  name: string
  /** What the map shows at first. */
  bounds: Bounds
  /** Where the listening ring starts. */
  start: [longitude: number, latitude: number]
  /** The boat trip that is there before someone draws one. */
  route: [longitude: number, latitude: number][]
  timeZone: string
  seas: [name: string, longitude: number, latitude: number][]
  land: number[][]
  lights: Light[]
}

export type CoastId = 'scotland' | 'brittany'

export const COASTS: Record<CoastId, Coast> = {
  scotland: {
    id: 'scotland',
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
    timeZone: 'Europe/London',
    seas: [
      ['The Minch', -5.75, 58.13],
      ['Sea of the Hebrides', -7.05, 56.72],
      ['Moray Firth', -3.3, 57.95],
      ['North Sea', -1.95, 56.75],
      ['Firth of Forth', -2.55, 56.17],
      ['Firth of Clyde', -5.0, 55.32],
      ['Atlantic Ocean', -7.15, 55.85],
    ],
    ...load(scotland as unknown as CoastFile),
  },
  brittany: {
    id: 'brittany',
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
    timeZone: 'Europe/Paris',
    seas: [
      ['English Channel', -4.2, 48.93],
      ['Iroise Sea', -5.1, 48.17],
      ['Bay of Biscay', -4.3, 47.42],
      ['Gulf of Saint-Malo', -2.35, 48.86],
    ],
    ...load(brittany as unknown as CoastFile),
  },
}

export const ALL_COASTS = Object.values(COASTS)
export const ALL_LIGHTS = ALL_COASTS.flatMap((coast) => coast.lights)

const byId = new Map(ALL_LIGHTS.map((light) => [light.id, light]))
export const lightById = (id: string) => byId.get(id)

const coastOfLight = new Map(
  ALL_COASTS.flatMap((coast) => coast.lights.map((light) => [light.id, coast])),
)
export const coastOf = (light: Light) => coastOfLight.get(light.id)!

function load(file: CoastFile): { land: number[][]; lights: Light[] } {
  return {
    land: file.land,
    lights: [...file.lights.map(lighthouse), ...file.beacons.map(airport)],
  }
}
