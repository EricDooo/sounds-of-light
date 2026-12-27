/**
 * Makes `src/lib/data/<coast>.json` from public map data. Run it with `bun run data`.
 * Downloads are kept in the folder below, outside OneDrive on purpose. Delete a file there to get a newer copy.
 */
import { mkdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { guessTimings, readTimings } from '../src/lib/lights/chart.ts'
import type { BeaconRow, CoastFile, LightRow } from '../src/lib/lights/coast-file.ts'
import type { Colour } from '../src/lib/lights/light.ts'

/** South, west, north and east of the lights to use, in degrees. */
type Area = [south: number, west: number, north: number, east: number]

const AREAS: Record<string, Area> = {
  scotland: [55.15, -7.9, 59.0, -1.5],
  brittany: [47.2, -5.3, 49.0, -1.9],
}

const RAW = join(process.env.LOCALAPPDATA ?? homedir(), 'sounds-of-light', 'raw')
const OUTPUT = join(import.meta.dir, '..', 'src', 'lib', 'data')

/** Lights that can't be seen this far away, in nautical miles, are left out: there are too many in harbours. */
const SMALLEST_RANGE = 6
const LONGEST_PATTERN = 90 // seconds
/** Lights nearer to each other than this, in degrees, are two halves of the same light. */
const SAME_SPOT = 0.004

interface MapObject {
  type: 'node' | 'way' | 'relation'
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags: Record<string, string>
}

/** A light that can be used, before the ones that stand together are sorted out. */
interface Candidate {
  id: string
  name: string
  longitude: number
  latitude: number
  colour: Colour
  range: number
  height: number
  character: string
  group: string
  durations: number[]
  isExact: boolean
}

async function main() {
  await mkdir(RAW, { recursive: true })
  await mkdir(OUTPUT, { recursive: true })
  const [world, navaids] = await Promise.all([landOutlines(), navigationAids()])

  for (const [name, area] of Object.entries(AREAS)) {
    const objects = await lightsOnTheMap(name, area)
    const candidates = objects.map(toCandidate).filter((light) => light !== null)
    const lights = withPitches(nameTheUnnamed(withoutDoubles(candidates)))
    const file: CoastFile = {
      lights,
      beacons: navaids.filter((row) => isInside(area, row[3], row[4])),
      land: landNear(world, area),
    }
    await Bun.write(join(OUTPUT, `${name}.json`), JSON.stringify(file))
    console.log(`${name}: ${lights.length} lights, ${file.beacons.length} airport beacons`)
  }
}

// Downloads

async function cached(file: string, download: () => Promise<Response>): Promise<string> {
  const saved = Bun.file(join(RAW, file))
  if (await saved.exists()) return saved.text()
  const response = await download()
  if (!response.ok) throw new Error(`Could not download ${file}: ${response.status}`)
  const text = await response.text()
  await Bun.write(saved, text)
  return text
}

async function lightsOnTheMap(name: string, area: Area): Promise<MapObject[]> {
  const query = `[out:json][timeout:50];nwr["seamark:type"~"^light_(major|minor)$"](${area});out tags center;`
  const text = await cached(`${name}.json`, () =>
    fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'User-Agent': 'sounds-of-light-data/1.0' },
      body: new URLSearchParams({ data: query }),
    }),
  )
  const answer = JSON.parse(text)
  return Array.isArray(answer) ? answer : answer.elements
}

/** Radio beacons that send their code in Morse, from OurAirports. */
async function navigationAids(): Promise<BeaconRow[]> {
  const text = await cached('navaids.csv', () =>
    fetch('https://davidmegginson.github.io/ourairports-data/navaids.csv'),
  )
  const [header, ...rows] = text.trim().split('\n').map(splitCsvLine)
  const column = (row: string[], name: string) => row[header!.indexOf(name)] ?? ''
  return rows
    .filter((row) => /^(VOR|VOR-DME|VORTAC|NDB|NDB-DME)$/.test(column(row, 'type')))
    .filter((row) => /^[A-Z]{2,3}$/.test(column(row, 'ident')))
    .map((row) => [
      `a${column(row, 'id')}`,
      column(row, 'ident'),
      column(row, 'name').replace('St.aAbs', 'St Abbs'), // a typing mistake in the source
      rounded(Number(column(row, 'longitude_deg')), 4),
      rounded(Number(column(row, 'latitude_deg')), 4),
    ])
}

const splitCsvLine = (line: string) =>
  [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((cell) =>
    (cell[1]?.replaceAll('""', '"') ?? cell[2] ?? '').trim(),
  )

// Lights

function toCandidate({ type, id, tags, ...place }: MapObject): Candidate | null {
  const range = numberIn(lightTag(tags, 'range'))
  const character = lightTag(tags, 'character').trim()
  const group = lightTag(tags, 'group')
  const period = numberIn(lightTag(tags, 'period'))
  if (range < SMALLEST_RANGE) return null

  const exact = readTimings(lightTag(tags, 'sequence'))
  const isExact = exact !== null && (!period || Math.abs(sum(exact) - period) <= 1)
  const durations = isExact ? exact : guessTimings({ character, group, period })
  if (!durations || !character || character === 'F' || sum(durations) > LONGEST_PATTERN) return null

  const { lat, lon } = place.center ?? place
  return {
    id: type[0] + id.toString(36),
    name: tidyName(tags['seamark:name'] ?? tags.name ?? ''),
    longitude: rounded(lon!, 4),
    latitude: rounded(lat!, 4),
    colour: firstColour(lightTag(tags, 'colour')),
    range,
    height: numberIn(lightTag(tags, 'height')),
    character,
    group: group === '1' ? '' : group,
    durations: durations.map((seconds) => rounded(seconds, 2)),
    isExact,
  }
}

/** Lights with several sectors have their tags numbered. The first sector is used for those. */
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

function tidyName(name: string): string {
  const tidy = name.replace(/\s+/g, ' ').replace(/\.$/, '').trim()
  const isShouting = tidy === tidy.toUpperCase()
  return isShouting
    ? tidy.toLowerCase().replace(/(^|[\s(-])\p{L}/gu, (start) => start.toUpperCase())
    : tidy
}

function withoutDoubles(lights: Candidate[]): Candidate[] {
  const strongestFirst = [...lights].sort(
    (a, b) => b.range - a.range || Number(b.isExact) - Number(a.isExact),
  )
  const kept: Candidate[] = []
  for (const light of strongestFirst)
    if (!kept.some((other) => isSameLight(light, other))) kept.push(light)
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

/** About a third of the lights have no name on the map. They are called after the nearest one that has. */
function nameTheUnnamed(lights: Candidate[]): Candidate[] {
  const named = lights.filter((light) => light.name)
  const distance = (a: Candidate, b: Candidate) =>
    Math.hypot(a.latitude - b.latitude, (a.longitude - b.longitude) * 0.6)
  return lights.map((light) => {
    if (light.name) return light
    const nearest = named.reduce((best, other) =>
      distance(light, other) < distance(light, best) ? other : best,
    )
    return { ...light, name: `Near ${nearest.name}` }
  })
}

/** Spreads the lights over three octaves, from the strongest at the bottom to the weakest at the top. */
function withPitches(strongestFirst: Candidate[]): LightRow[] {
  return strongestFirst.map((light, rank) => [
    light.id,
    light.name,
    light.longitude,
    light.latitude,
    light.colour,
    light.range,
    Math.round(47 + (rank / strongestFirst.length) * 36),
    light.character,
    light.group,
    light.durations,
    light.isExact ? 1 : 0,
  ])
}

// Land

interface Topology {
  transform: { scale: [number, number]; translate: [number, number] }
  arcs: [number, number][][]
  objects: { land: { geometries: { type: string; arcs: number[][] | number[][][] }[] } }
}

type Outline = [longitude: number, latitude: number][]

/** Natural Earth's coastlines, which are in the public domain. */
async function landOutlines(): Promise<Outline[]> {
  const text = await cached('land-10m.json', () =>
    fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-10m.json'),
  )
  const { transform, arcs, objects }: Topology = JSON.parse(text)
  const lines = arcs.map((arc) => {
    let [x, y] = [0, 0]
    return arc.map(([dx, dy]): [number, number] => {
      x += dx
      y += dy
      return [
        x * transform.scale[0] + transform.translate[0],
        y * transform.scale[1] + transform.translate[1],
      ]
    })
  })
  // A negative number means that the line is followed backwards.
  const line = (index: number) => (index < 0 ? [...lines[~index]!].reverse() : lines[index]!)
  const outline = (indices: number[]) =>
    indices.flatMap((index, i) => (i ? line(index).slice(1) : line(index)))

  return objects.land.geometries.flatMap(({ type, arcs }) => {
    const polygons = (type === 'MultiPolygon' ? arcs : [arcs]) as number[][][]
    return polygons.map((rings) => outline(rings[0]!))
  })
}

/** Every piece of land that reaches into the area. Parts far outside it keep only a few points. */
function landNear(world: Outline[], [south, west, north, east]: Area): number[][] {
  const surroundings: Area = [south - 0.6, west - 1, north + 0.6, east + 1]
  const isNear = ([longitude, latitude]: [number, number]) =>
    isInside(surroundings, longitude, latitude)
  return world
    .filter((outline) => outline.some(isNear))
    .map((outline) =>
      outline
        .filter((point, i) => isNear(point) || i % 25 === 0)
        .flatMap((point) => point.map((degrees) => rounded(degrees, 3))),
    )
}

// Small helpers

const isInside = ([south, west, north, east]: Area, longitude: number, latitude: number) =>
  latitude > south && latitude < north && longitude > west && longitude < east

const numberIn = (text: string) => Number(text.match(/\d+(\.\d+)?/)?.[0] ?? 0)
const rounded = (value: number, digits: number) => Number(value.toFixed(digits))
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

await main()
