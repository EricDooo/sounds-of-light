import { join } from 'node:path'
import { openWorld } from '../src/lib/lights/world.ts'

/** Tests import this file to have the real lights and coastlines. */
const read = (name: string) =>
  Bun.file(join(import.meta.dir, '..', 'src', 'lib', 'data', name)).json()

openWorld(await read('lights.json'), await read('land.json'))
