import { mkdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

/** Outside OneDrive on purpose. Delete a file there to get a newer copy. */
const RAW = join(process.env.LOCALAPPDATA ?? homedir(), 'sounds-of-light', 'raw')

export interface MapObject {
  type: 'node' | 'way' | 'relation'
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags: Record<string, string>
}

/** Every light in the world that is in OpenStreetMap, about 30,000. */
export async function lightsOnTheMap(): Promise<MapObject[]> {
  const types = ['light_major', 'light_minor'].map((type) => `nwr["seamark:type"="${type}"];`)
  const query = `[out:json][timeout:240];(${types.join('')});out tags center;`
  const text = await cached('world.json', () =>
    fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'User-Agent': 'sounds-of-light-data/1.0' },
      body: new URLSearchParams({ data: query }),
    }),
  )
  return JSON.parse(text).elements
}

/** Radio beacons and where they are, from OurAirports. Each row has its values by the name of the column. */
export async function navigationAids(): Promise<Record<string, string>[]> {
  const text = await cached('navaids.csv', () =>
    fetch('https://davidmegginson.github.io/ourairports-data/navaids.csv'),
  )
  const [header, ...rows] = text.trim().split('\n').map(splitCsvLine)
  return rows.map((row) => Object.fromEntries(header!.map((name, i) => [name, row[i] ?? ''])))
}

const splitCsvLine = (line: string) =>
  [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((cell) =>
    (cell[1]?.replaceAll('""', '"') ?? cell[2] ?? '').trim(),
  )

/** Coastlines, countries and lakes from Natural Earth, which are in the public domain. */
export const landTopology = () =>
  cached('land-10m.json', () =>
    fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-10m.json'),
  )
export const countryTopology = () =>
  cached('countries-50m.json', () =>
    fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json'),
  )
export const lakeShapes = () =>
  cached('lakes-10m.json', () =>
    fetch(
      'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_lakes.geojson',
    ),
  )

async function cached(file: string, download: () => Promise<Response>): Promise<string> {
  await mkdir(RAW, { recursive: true })
  const saved = Bun.file(join(RAW, file))
  if (await saved.exists()) return saved.text()
  const response = await download()
  if (!response.ok) throw new Error(`Could not download ${file}: ${response.status}`)
  const text = await response.text()
  await Bun.write(saved, text)
  return text
}
