import type { Colour } from './light.ts'

/** What `tools/build-data.ts` writes and `coasts.ts` reads. Rows are lists instead of objects to keep the files small. */
export interface CoastFile {
  lights: LightRow[]
  beacons: BeaconRow[]
  /** The outline of each piece of land: longitude, latitude, longitude, latitude and so on. */
  land: number[][]
}

export type LightRow = [
  id: string,
  name: string,
  longitude: number,
  latitude: number,
  colour: Colour,
  /** How far away it can be seen, in nautical miles. */
  range: number,
  pitch: number,
  character: string,
  group: string,
  /** Seconds on, off, on, off and so on. */
  durations: number[],
  /** 1 if the chart gives exact timings, 0 if they are a guess from the number of flashes. */
  isExact: 0 | 1,
]

export type BeaconRow = [
  id: string,
  code: string,
  name: string,
  longitude: number,
  latitude: number,
]
