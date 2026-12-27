import { describe, expect, test } from 'bun:test'
import { routeLength, simplifyRoute, type Place } from '../src/lib/geography.ts'
import { COASTS } from '../src/lib/lights/coasts.ts'
import { readSong, writeSong } from '../src/lib/sharing.ts'
import { starterSong, type Song } from '../src/lib/song.ts'

const [first, second] = starterSong().picked as [string, string]
const FULL_SONG: Song = {
  title: 'Night & fog, 100%',
  mode: 'choose',
  coast: 'scotland',
  ring: starterSong().ring,
  route: starterSong().route,
  picked: [first, COASTS.brittany.lights[0]!.id],
  instruments: { [first]: 'kick' },
  volumes: { [first]: 40 },
  muted: [second],
  beatsPerMinute: 125,
  mood: 'dark',
  inTime: false,
  fog: 35,
  airports: true,
  atSunset: true,
}

describe('links', () => {
  test('a song comes back the same', () => {
    expect(readSong(writeSong(FULL_SONG))).toEqual(FULL_SONG)
  })

  test('a boat trip comes back the same, within a kilometre', () => {
    const trip: Song = { ...starterSong('brittany'), mode: 'sail' }
    const back = readSong(writeSong(trip))!
    expect(back.route).toHaveLength(trip.route.length)
    expect(Math.abs(routeLength(back.route) - routeLength(trip.route))).toBeLessThan(3)
  })

  test('links stay short enough to send', () => {
    const route: Place[] = Array.from({ length: 300 }, (_, i) => [
      -7 + i / 100,
      57 + Math.sin(i / 20),
    ])
    const long: Song = { ...starterSong(), mode: 'sail', route: simplifyRoute(route, 32) }
    expect(writeSong(long).length).toBeLessThan(600)
  })

  test('links without a song, or with nonsense in them, do no harm', () => {
    expect(readSong('')).toBeNull()
    expect(readSong('#play=dance&coast=scotland')).toBeNull()
    expect(readSong('#play=listen&coast=constructor')).toBeNull()
    const odd = readSong(
      '#play=choose&coast=scotland&lights=x.n1.__proto__&sounds=x_y&tempo=99999&fog=-3&ring=a_b_c&mood=toString',
    )!
    expect(odd.picked).toEqual([])
    expect(odd.instruments).toEqual({})
    expect(odd.beatsPerMinute).toBe(90)
    expect(odd.fog).toBe(0)
    expect(odd.mood).toBe('calm')
  })

  // Links that people already have must keep working. Never change this one.
  test('a link from the first version still opens', () => {
    const link = `#play=choose&coast=scotland&lights=${first}.${second}&sounds=${first}_bass&tempo=90&mood=calm`
    expect(readSong(link)).toMatchObject({
      picked: [first, second],
      instruments: { [first]: 'bass' },
    })
  })
})
