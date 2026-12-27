/** Makes the files in `src/lib/data/` from public map data. Run it with `bun run data`. */
import { join } from 'node:path'
import { distanceKm, eastOfSeam } from '../src/lib/geography.ts'
import { guessTimings, readTimings } from '../src/lib/lights/chart.ts'
import type { Colour } from '../src/lib/lights/light.ts'
import type { BeaconRow, LightRow, WorldFile } from '../src/lib/lights/world-file.ts'
import { packLand } from '../src/lib/map/land.ts'
import { lightsOnTheMap, navigationAids, type MapObject } from './downloads.ts'
import { countryFinder, landOutlines } from './outlines.ts'

const OUTPUT = join(import.meta.dir, '..', 'src', 'lib', 'data')

/** Lights that can't be seen this far away, in nautical miles, are left out: there are too many in harbours. */
const SMALLEST_RANGE = 6
const LONGEST_PATTERN = 90 // seconds
/** Lights nearer to each other than this, in degrees, are two halves of the same light. */
const SAME_SPOT = 0.004
/** Beacons further away from every light are left out, since they are never heard together. */
const BEACON_REACH = 60 // kilometres
const NEARBY = 80 // kilometres

/** The first two coasts on the site. Their lights keep the notes they had, so that older songs still sound the same. */
const FIRST_COASTS: Record<string, [south: number, west: number, north: number, east: number]> = {
  scotland: [55.2, -7.9, 59.0, -1.58],
  brittany: [47.2, -5.3, 49.0, -1.9],
}

/** A light that can be used, before the ones that stand together are sorted out. */
interface Candidate {
  id: string
  name: string
  region: string
  longitude: number
  latitude: number
  colour: Colour
  range: number
  character: string
  group: string
  durations: number[]
  isExact: boolean
}

async function main() {
  const objects = await lightsOnTheMap()
  const candidates = objects.map(toCandidate).filter((light) => light !== null)
  const lights = nameTheUnnamed(withoutDoubles(candidates))
  const beacons = (await beaconsOfAirports()).filter((beacon) => isNearALight(beacon, lights))

  const countryOf = await countryFinder()
  const countries: string[] = []
  const countryNumber = (longitude: number, latitude: number) => {
    const name = countryOf([longitude, latitude])
    if (!countries.includes(name)) countries.push(name)
    return countries.indexOf(name)
  }
  const file: WorldFile = {
    countries,
    lights: withPitches(lights).map(([light, pitch]) => toRow(light, pitch, countryNumber)),
    beacons: beacons.map(([id, code, name, , longitude, latitude]) => {
      return [id, code, name, countryNumber(longitude, latitude), longitude, latitude]
    }),
  }
  const land = packLand(
    await landOutlines(lights.map((light) => [light.longitude, light.latitude])),
  )

  await Bun.write(join(OUTPUT, 'lights.json'), JSON.stringify(file))
  await Bun.write(join(OUTPUT, 'land.json'), JSON.stringify(land))
  const points = land.reduce((total, outline) => total + outline.length / 2, 0)
  console.log(`${lights.length} lights, ${lights.filter((light) => light.isExact).length} exact`)
  console.log(`${beacons.length} airport beacons, ${countries.length} countries`)
  console.log(`${land.length} pieces of land with ${points} points`)
}

// Airports

/** Radio beacons that send their code in Morse. Their country is filled in later. */
async function beaconsOfAirports(): Promise<BeaconRow[]> {
  const rows = await navigationAids()
  return rows
    .filter((row) => /^(VOR|VOR-DME|VORTAC|NDB|NDB-DME)$/.test(row.type!))
    .filter((row) => /^[A-Z]{2,3}$/.test(row.ident!))
    .map((row) => [
      `a${row.id}`,
      row.ident!,
      row.name!.replace('St.aAbs', 'St Abbs'), // a typing mistake in the source
      0,
      rounded(eastOfSeam(Number(row.longitude_deg)), 3),
      rounded(Number(row.latitude_deg), 3),
    ])
}

const isNearALight = ([, , , , longitude, latitude]: BeaconRow, lights: Candidate[]) =>
  lights.some(
    (light) =>
      Math.abs(light.latitude - latitude) < 1 &&
      distanceKm([light.longitude, light.latitude], [longitude, latitude]) < BEACON_REACH,
  )

// Lights

function toCandidate({ type, id, tags, ...place }: MapObject): Candidate | null {
  if (isOutOfUse(tags)) return null
  const { lat, lon } = place.center ?? place
  const region = regionOf(lon!, lat!)
  const main = region in FIRST_COASTS ? tags : strongestLight(tags)
  const read = (name: string) => lightTag(main, name) || lightTag(tags, name)

  const range = numberIn(read('range'))
  const character = read('character').trim()
  const group = lightTag(main, 'group')
  const period = numberIn(read('period'))
  if (range < SMALLEST_RANGE) return null

  const exact = readTimings(lightTag(main, 'sequence'))
  const isExact = exact !== null && (!period || Math.abs(sum(exact) - period) <= 1)
  const durations = isExact ? exact : guessTimings({ character, group, period })
  if (!durations || !character || character === 'F' || sum(durations) > LONGEST_PATTERN) return null

  return {
    id: type[0] + id.toString(36),
    name: tidyName(readableName(tags)),
    region,
    longitude: rounded(eastOfSeam(lon!), 4),
    latitude: rounded(lat!, 4),
    colour: firstColour(read('colour')),
    range,
    character,
    group: group === '1' ? '' : group,
    durations: durations.map((seconds) => rounded(seconds, 2)),
    isExact,
  }
}

function isOutOfUse(tags: Record<string, string>): boolean {
  const status = `${tags['seamark:light:status']} ${tags['seamark:status']}`
  return (
    /extinguished|not.in.use/.test(status) ||
    /\bunlit\b/i.test(`${tags['seamark:name']} ${tags.name}`)
  )
}

/** Some lighthouses have several lights, with numbers in their tags. This keeps the one that reaches furthest. */
function strongestLight(tags: Record<string, string>): Record<string, string> {
  if (tags['seamark:light:character']) return tags
  const numbers = new Set(
    Object.keys(tags).flatMap((key) => key.match(/^seamark:light:(\d+):/)?.[1] ?? []),
  )
  const rangeOf = (number: string) => numberIn(tags[`seamark:light:${number}:range`] ?? '')
  const [strongest] = [...numbers].sort((a, b) => rangeOf(b) - rangeOf(a) || Number(a) - Number(b))
  if (!strongest) return tags
  return Object.fromEntries(
    Object.entries(tags).filter(([key]) => key.startsWith(`seamark:light:${strongest}:`)),
  )
}

/** Reads a tag, or the first of them if there are several with numbers. */
function lightTag(tags: Record<string, string>, name: string): string {
  const plain = tags[`seamark:light:${name}`]
  if (plain !== undefined) return plain
  const numbered = new RegExp(`^seamark:light:\\d+:${name}$`)
  const key = Object.keys(tags)
    .sort()
    .find((key) => numbered.test(key))
  return key ? tags[key]! : ''
}

function firstColour(text: string): Colour {
  const colour = text.split(';')[0]
  return colour === 'red' || colour === 'green' || colour === 'yellow' ? colour : 'white'
}

/** The name in Latin letters if the map has one, since the page is in English. */
function readableName(tags: Record<string, string>): string {
  const names = [tags['seamark:name'], tags.name, tags['name:en'], tags.int_name].filter(Boolean)
  const isLatin = (name?: string) => !/[^\p{Script=Latin}\p{Script=Common}\p{M}]/u.test(name!)
  return names.find(isLatin) ?? names[0] ?? ''
}

function tidyName(name: string): string {
  const tidy = name.replace(/\s+/g, ' ').replace(/\.$/, '').trim()
  const isShouting = tidy === tidy.toUpperCase()
  return isShouting
    ? tidy.toLowerCase().replace(/(^|[\s(-])\p{L}/gu, (start) => start.toUpperCase())
    : tidy
}

/** One of the first coasts, or a square of ten degrees. */
function regionOf(longitude: number, latitude: number): string {
  for (const [name, [south, west, north, east]] of Object.entries(FIRST_COASTS)) {
    if (latitude > south && latitude < north && longitude > west && longitude < east) return name
  }
  return `${Math.floor(longitude / 10)} ${Math.floor(latitude / 10)}`
}

function withoutDoubles(lights: Candidate[]): Candidate[] {
  const strongestFirst = [...lights].sort(
    (a, b) => b.range - a.range || Number(b.isExact) - Number(a.isExact),
  )
  const kept: Candidate[] = []
  const squares = new Map<string, Candidate[]>()
  const size = SAME_SPOT * 10
  for (const light of strongestFirst) {
    const [column, row] = [Math.floor(light.longitude / size), Math.floor(light.latitude / size)]
    const around = [-1, 0, 1].flatMap((dx) =>
      [-1, 0, 1].flatMap((dy) => squares.get(`${column + dx} ${row + dy}`) ?? []),
    )
    if (around.some((other) => light.region === other.region && isSameLight(light, other))) continue
    kept.push(light)
    const square = `${column} ${row}`
    squares.set(square, [...(squares.get(square) ?? []), light])
  }
  return kept
}

function isSameLight(a: Candidate, b: Candidate): boolean {
  const isWithin = (distance: number) =>
    Math.abs(a.latitude - b.latitude) < distance &&
    Math.abs(a.longitude - b.longitude) < distance * 2
  const looksTheSame =
    a.character === b.character &&
    a.group === b.group &&
    a.colour === b.colour &&
    Math.abs(sum(a.durations) - sum(b.durations)) < 0.1
  return isWithin(SAME_SPOT) || (looksTheSame && isWithin(SAME_SPOT * 5))
}

/** About a fifth of the lights have no name on the map. They are called after the nearest one that has. */
function nameTheUnnamed(lights: Candidate[]): Candidate[] {
  const named = lights.filter((light) => light.name)
  return lights.map((light) => {
    if (light.name) return light
    const here: [number, number] = [light.longitude, light.latitude]
    let [nearest, closest] = ['', NEARBY]
    for (const { name, longitude, latitude } of named) {
      if (Math.abs(latitude - light.latitude) > 1) continue
      const distance = distanceKm(here, [longitude, latitude])
      if (distance < closest) [nearest, closest] = [name, distance]
    }
    return { ...light, name: nearest ? `Near ${nearest}` : 'Lone light' }
  })
}

/** Spreads the lights of each region over three octaves, from the strongest at the bottom to the weakest at the top. */
function withPitches(strongestFirst: Candidate[]): [Candidate, pitch: number][] {
  const sizes: Record<string, number> = {}
  for (const { region } of strongestFirst) sizes[region] = (sizes[region] ?? 0) + 1
  const ranks: Record<string, number> = {}
  return strongestFirst.map((light) => {
    const rank = (ranks[light.region] ??= 0)
    ranks[light.region]!++
    return [light, Math.round(47 + (rank / sizes[light.region]!) * 36)]
  })
}

function toRow(
  light: Candidate,
  pitch: number,
  countryNumber: (longitude: number, latitude: number) => number,
): LightRow {
  const { id, name, longitude, latitude, colour, range, character, group, durations } = light
  return [
    id,
    name,
    countryNumber(longitude, latitude),
    rounded(longitude, 3),
    rounded(latitude, 3),
    colour,
    range,
    pitch,
    character,
    group,
    durations,
    light.isExact ? 1 : 0,
  ]
}

// Small helpers

const numberIn = (text: string) => Number(text.match(/\d+(\.\d+)?/)?.[0] ?? 0)
const rounded = (value: number, digits: number) => Number(value.toFixed(digits))
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

await main()
