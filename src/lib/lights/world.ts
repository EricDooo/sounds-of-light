import { distanceKm, type Bounds, type Place } from '../geography.ts'
import { unpackLand, type Land } from '../map/land.ts'
import { airport, lighthouse, type Light } from './light.ts'
import type { WorldFile } from './world-file.ts'

const KM_PER_DEGREE = 110.9

/** Everything on the map. Empty until `openWorld` is called, once the files have arrived. */
let lights: Light[] = []
let land: Land = []
const byId = new Map<string, Light>()

export function openWorld(file: WorldFile, packedLand: Land) {
  const { countries } = file
  lights = [
    ...file.lights.map((row) => lighthouse(row, countries)),
    ...file.beacons.map((row) => airport(row, countries)),
  ]
  for (const light of lights) byId.set(light.id, light)
  land = unpackLand(packedLand)
}

/** Lighthouses that can be seen from furthest away come first, and airports last. */
export const allLights = () => lights
export const allLand = () => land
export const lightById = (id: string) => byId.get(id)

export const placeOf = (light: Light): Place => [light.longitude, light.latitude]

export const lightsIn = ([west, south, east, north]: Bounds) =>
  lights.filter(
    ({ longitude, latitude }) =>
      latitude > south && latitude < north && longitude > west && longitude < east,
  )

/** The lights within a distance in kilometres, the nearest first. */
export function lightsAround(place: Place, radius: number): { light: Light; distance: number }[] {
  const around: { light: Light; distance: number }[] = []
  for (const light of lights) {
    // Most lights are far away. This rules them out without working out the distance.
    if (Math.abs(light.latitude - place[1]) * KM_PER_DEGREE > radius) continue
    const distance = distanceKm(place, placeOf(light))
    if (distance < radius) around.push({ light, distance })
  }
  return around.sort((a, b) => a.distance - b.distance)
}
