import type { Colour } from './light.ts'

/** What `tools/build-data.ts` writes and `world.ts` reads. Rows are lists instead of objects to keep the file small. */
export interface WorldFile {
  countries: string[]
  /** The ones that can be seen from furthest away come first. */
  lights: LightRow[]
  beacons: BeaconRow[]
}

export type LightRow = [
  id: string,
  name: string,
  /** Where its name is in the list of countries. */
  country: number,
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
  country: number,
  longitude: number,
  latitude: number,
]
