import landUrl from '../data/land.json?url'
import lightsUrl from '../data/lights.json?url'
import { openWorld } from './world.ts'

/** The page asks for these early, so that they arrive while the scripts are still loading. */
export const WORLD_FILES = [lightsUrl, landUrl]

export async function downloadWorld() {
  const [lights, land] = await Promise.all(WORLD_FILES.map(readJson))
  openWorld(lights, land)
}

async function readJson(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return response.json()
}
