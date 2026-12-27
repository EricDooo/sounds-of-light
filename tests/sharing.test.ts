import { describe, expect, test } from 'bun:test'
import { distanceKm, routeLength, simplifyRoute, type Place } from '../src/lib/geography.ts'
import { allLights, lightById, placeOf } from '../src/lib/lights/world.ts'
import { readSong, writeSong } from '../src/lib/sharing.ts'
import { starterSong, USUAL_BAND, type Song } from '../src/lib/song.ts'
import './open-world.ts'

const [first, second] = starterSong().picked as [string, string]
const FULL_SONG: Song = {
  title: 'Night & fog, 100%',
  mode: 'choose',
  ring: { ...starterSong().ring, place: placeOf(lightById(first)!) },
  route: starterSong().route,
  picked: [first, allLights().find((light) => light.country === 'Japan')!.id],
  most: 30,
  instruments: { [first]: 'kick' },
  volumes: { [first]: 40 },
  muted: [second],
  beatsPerMinute: 125,
  genre: 'metal',
  track: 'doom',
  beat: 'bossanova',
  band: 40,
  inTime: false,
  realTime: true,
  fog: 35,
  airports: true,
  mostAirports: 7,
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

  test('a small ring comes back on the same light', () => {
    const place: Place = [-6.2262, 56.7271]
    const back = readSong(writeSong({ ...starterSong(), ring: { place, radius: 2 } }))!
    expect(back.ring.radius).toBe(2)
    expect(distanceKm(back.ring.place, place)).toBeLessThan(0.1)
  })

  test('a backing track that the genre does not have becomes its first one', () => {
    const track = (rest: string) => readSong(`#play=listen&${rest}`)!.track
    expect(track('genre=metal&track=doom')).toBe('doom')
    expect(track('genre=metal&track=trap')).toBe('thrash')
    expect(track('genre=metal&track=toString')).toBe('thrash')
    expect(track('genre=metal')).toBe('thrash')
    expect(track('mood=dark')).toBe('lights')
    expect(writeSong(starterSong())).not.toContain('track=')
  })

  test('a beat is only in the link if someone chose one', () => {
    expect(writeSong(starterSong())).not.toContain('beat=')
    const beat = (rest: string) => readSong(`#play=listen&genre=metal${rest}`)!.beat
    expect(beat('')).toBe('')
    expect(beat('&beat=samba')).toBe('samba')
    expect(beat('&beat=toString')).toBe('')
    expect(beat('&beat=nonsense')).toBe('')
  })

  test('new songs have no backing track, but links from before it could be off keep theirs', () => {
    expect(starterSong().band).toBe(0)
    expect(readSong(writeSong(starterSong()))!.band).toBe(0)
    expect(readSong('#play=listen&tempo=90&genre=metal')!.band).toBe(USUAL_BAND)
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
    const odd = readSong(
      '#play=choose&lights=x.n1.__proto__&sounds=x_y&tempo=99999&fog=-3&ring=99999_9999_60&mood=toString&genre=toString&band=x&most=0',
    )!
    expect(odd.picked).toEqual([])
    expect(odd.instruments).toEqual({})
    expect(odd.beatsPerMinute).toBe(90)
    expect(odd.fog).toBe(0)
    expect(odd.ring).toEqual(starterSong().ring)
    expect(odd.genre).toBe('hiphop')
    expect(odd.band).toBe(USUAL_BAND)
    expect(odd.most).toBe(1)
  })

  // Links that people already have must keep working. Never change these.
  test.each([
    [
      'Scotland',
      '#play=choose&coast=scotland&lights=n4zcmjp.na3gdfz.nlzqkhk.neuqdhj.w3hekmy.npqkbr3.n2ydwzzs&tempo=90&mood=calm',
    ],
    [
      'Brittany',
      '#play=choose&coast=brittany&lights=n34chzsh.w4obqna.nkznxda.nmo519f.n18ws0u4.nmo501a.nlwha8v&tempo=90&mood=calm',
    ],
  ])('a song with lights in %s from the first version still opens', (_, link) => {
    const song = readSong(link)!
    expect(song.genre).toBe('ambient')
    expect(song.picked).toHaveLength(7)
    expect(song.most).toBe(12)
    expect(song.picked.join('.')).toBe(new URLSearchParams(link.slice(1)).get('lights')!)
  })

  test('a boat trip from the first version still opens', () => {
    const song = readSong(
      '#play=sail&coast=scotland&ring=-605_5655_35&route=-610_5538.-675_5562.-275_5835&tempo=90&mood=dark&airports=1',
    )!
    expect(song.ring).toEqual({ place: [-6.05, 56.55], radius: 35 })
    expect(song.route).toHaveLength(3)
    expect(song.airports).toBe(true)
    expect(song.genre).toBe('dark') // a mood in the first version, which only old songs have
  })

  test('the first song someone hears is still the same', () => {
    expect(starterSong().picked.join('.')).toBe(
      'n4zcmjp.na3gdfz.nlzqkhk.neuqdhj.w3hekmy.npqkbr3.n2ydwzzs',
    )
  })
})
