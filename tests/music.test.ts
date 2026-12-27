import { describe, expect, test } from 'bun:test'
import {
  notesBetween,
  sunsetEntrances,
  tripLength,
  voicesAt,
  wholeSong,
} from '../src/lib/hearing.ts'
import { allLights, lightById, placeOf } from '../src/lib/lights/world.ts'
import { flashesBetween, isLitAt } from '../src/lib/lights/pattern.ts'
import { timingOf, type Note } from '../src/lib/music/composer.ts'
import { GENRE_IDS, genreOf, GENRES, type GenreId } from '../src/lib/music/genres.ts'
import { chordAt, nearestInChord } from '../src/lib/music/harmony.ts'
import { LightClock, speedOf } from '../src/lib/music/light-clock.ts'
import { midiFile } from '../src/lib/music/midi.ts'
import { isDrum } from '../src/lib/music/strike.ts'
import { readSong } from '../src/lib/sharing.ts'
import { asPlayed, balancedMix, LIGHTS, starterSong, type Song } from '../src/lib/song.ts'
import './open-world.ts'

const ALWAYS_ON = new Map<string, number>()
const EVERY_GENRE = Object.keys(GENRES) as GenreId[]
const song = (changes: Partial<Song> = {}): Song => ({ ...starterSong(), ...changes })

describe('songs', () => {
  test.each(EVERY_GENRE)('%s: small pieces give the same notes as all at once', (genre) => {
    const choose = song({ mode: 'choose', genre })
    const pieces = []
    for (let time = 0; time < 60; time += 0.25)
      pieces.push(...notesBetween(choose, ALWAYS_ON, time, time + 0.25))
    const key = (note: Note) => `${note.time} ${note.track} ${note.sound} ${note.pitch}`
    const whole = notesBetween(choose, ALWAYS_ON, 0, 60)
    expect(whole.length).toBeGreaterThan(20)
    expect(pieces.map(key).sort()).toEqual(whole.map(key).sort())
  })

  test.each(EVERY_GENRE)('%s: every note belongs to the chord of the moment', (genre) => {
    for (const { pitch, sound, time } of notesBetween(song({ genre }), ALWAYS_ON, 0, 128)) {
      if (!isDrum(sound)) expect(chordAt(genreOf(genre), time)).toContain(pitch % 12)
    }
  })

  test.each(EVERY_GENRE)('%s: in time, every note sits on a sixteenth, straight or late', (id) => {
    const late = genreOf(id).timing.swing
    for (const { time } of notesBetween(song({ genre: id }), ALWAYS_ON, 0, 128)) {
      const step = Math.round(time * 2 - late / 2)
      const expected = step % 2 ? step + late : step
      expect(time * 2).toBeCloseTo(expected, 6)
    }
  })

  test('out of time, the lights keep their own rhythm', () => {
    const loose = notesBetween(song({ mode: 'choose', inTime: false }), ALWAYS_ON, 0, 64)
    expect(loose.some((note) => (note.time * 2) % 1 !== 0)).toBe(true)
  })

  test('in real time, every flash on the chart is a note, a second for a second, without a band', () => {
    const real = song({ mode: 'choose', realTime: true, genre: 'metal' })
    expect(speedOf(asPlayed(real).beatsPerMinute)).toBe(1)
    const notes = notesBetween(real, ALWAYS_ON, 0, 200)
    expect(notes.every((note) => note.light)).toBe(true)
    for (const id of real.picked) {
      const { pattern } = lightById(id)!
      const times = notes.filter((note) => note.light!.id === id).map((note) => note.time)
      const round = pattern.flashes.length
      for (let i = round; i < times.length; i++) {
        expect(times[i]! - times[i - round]!).toBeCloseTo(pattern.length, 6)
      }
    }
    expect(asPlayed({ ...real, realTime: false }).beatsPerMinute).toBe(real.beatsPerMinute)
  })

  test('muted lights are silent and quieter ones are softer', () => {
    const [first, second] = song().picked as [string, string]
    const quiet = song({ mode: 'choose', muted: [first], volumes: { [second]: 50 } })
    const notes = notesBetween(quiet, ALWAYS_ON, 0, 64)
    expect(notes.some((note) => note.light?.id === first)).toBe(false)
    expect(
      Math.max(...notes.filter((n) => n.light?.id === second).map((n) => n.loudness)),
    ).toBeLessThan(0.45)
  })
})

describe('genres', () => {
  const linesOf = (id: GenreId) => {
    const { drums, fill, parts } = genreOf(id)
    return [
      ...Object.values(drums),
      ...Object.values(fill ?? {}),
      ...parts.map((part) => part.line),
    ]
  }

  test('there are ten to choose from, and the old moods are not among them', () => {
    expect(GENRE_IDS).toHaveLength(10)
    expect(GENRE_IDS).not.toContain('dark')
  })

  test('every line of the band is one or two bars long and uses only signs that mean something', () => {
    for (const line of EVERY_GENRE.flatMap(linesOf)) {
      expect([16, 32]).toContain(line.replaceAll(' ', '').length)
      expect(line).toMatch(/^[XxorR57. -]+$/)
    }
  })

  test('the band can be turned down and off, and ambient has none', () => {
    const band = (changes: Partial<Song>) =>
      notesBetween(song(changes), ALWAYS_ON, 0, 64).filter((note) => !note.light)
    const loudest = (notes: Note[]) => Math.max(...notes.map((note) => note.loudness))
    expect(band({ genre: 'metal' }).length).toBeGreaterThan(100)
    expect(loudest(band({ band: 30 }))).toBeCloseTo(loudest(band({ band: 60 })) / 2)
    expect(band({ band: 0 })).toEqual([])
    expect(band({ genre: 'ambient' })).toEqual([])
  })

  test('every eighth bar of the drums is different', () => {
    const drums = (bar: number) =>
      notesBetween(song({ genre: 'hiphop' }), ALWAYS_ON, bar * 8 - 1e-3, bar * 8 + 7.9)
        .filter((note) => note.track === 'Drums')
        .map((note) => `${(note.time % 8).toFixed(2)} ${note.sound}`)
    expect(drums(2)).toEqual(drums(4))
    expect(drums(7)).not.toEqual(drums(5))
  })

  test('a light flashes at the moment its note plays, in every genre', () => {
    for (const id of EVERY_GENRE) {
      const timing = timingOf(genreOf(id), true)
      for (const light of allLights().slice(0, 400)) {
        for (const { time } of flashesBetween(light, timing, 20, 60)) {
          expect(isLitAt(light, timing, time + 0.01)).toBe(true)
        }
      }
    }
  })

  // Written down from the first version, before there were genres. These must never change.
  test('a song from the first version still has the same notes', () => {
    const old = readSong(
      '#play=choose&coast=scotland&lights=n4zcmjp.na3gdfz.nlzqkhk.neuqdhj.w3hekmy.npqkbr3.n2ydwzzs&tempo=90&mood=dark',
    )!
    const notes = notesBetween(old, ALWAYS_ON, -1e-3, 40)
      .map((note) => `${note.time} ${note.pitch} ${note.length} ${note.loudness.toFixed(3)}`)
      .sort()
    expect(Bun.hash(notes.join('|')).toString()).toBe('6023015653944757369')
  })
})

describe('listening', () => {
  test('the ring hears only what is inside it, the nearest first, and not too many', () => {
    const voices = voicesAt(song({ ring: { place: [-6.05, 56.55], radius: 140 } }), 0, ALWAYS_ON)
    expect(voices).toHaveLength(LIGHTS.usual)
    expect(voices.map((v) => v.loudness)).toEqual(
      voices.map((v) => v.loudness).sort((a, b) => b - a),
    )
    expect(voicesAt(song({ ring: { place: [-9, 60], radius: 15 } }), 0, ALWAYS_ON)).toHaveLength(0)
  })

  test('a small ring picks out a single light', () => {
    const lone = allLights().find((light) => light.name === 'Ardnamurchan')!
    const voices = voicesAt(song({ ring: { place: placeOf(lone), radius: 2 } }), 0, ALWAYS_ON)
    expect(voices.map((voice) => voice.light.name)).toEqual(['Ardnamurchan'])
  })

  test('the number of lights can be set, and a crowd is not louder than a few', () => {
    const wide = song({ ring: { place: [-6.05, 56.55], radius: 140 } })
    const hear = (most: number) => voicesAt({ ...wide, most }, 0, ALWAYS_ON)
    const power = (most: number) => hear(most).reduce((sum, v) => sum + v.loudness ** 2, 0)
    expect(hear(3)).toHaveLength(3)
    expect(hear(LIGHTS.most)).toHaveLength(LIGHTS.most)
    expect(power(LIGHTS.most)).toBeLessThan(power(LIGHTS.usual) * 1.2)

    const picked = allLights()
      .slice(0, 30)
      .map(({ id }) => id)
    const chosen = song({ mode: 'choose', picked, most: 20 })
    expect(voicesAt(chosen, 0, ALWAYS_ON)).toHaveLength(20)
  })

  test('a mix has as many lights as wanted', () => {
    expect(balancedMix(allLights(), 4)).toHaveLength(4)
    expect(balancedMix(allLights(), LIGHTS.usual)).toHaveLength(7)
    expect(balancedMix(allLights(), LIGHTS.most).length).toBeGreaterThan(25)
  })

  test('airports join in only when asked', () => {
    const glasgow = song({ ring: { place: [-4.43, 55.87], radius: 60 } })
    const airports = (s: Song) =>
      voicesAt(s, 0, ALWAYS_ON).filter((v) => v.light.kind === 'airport')
    expect(airports(glasgow)).toHaveLength(0)
    expect(airports({ ...glasgow, airports: true })).toHaveLength(2)
  })

  test('lights far apart are heard on both sides, and neighbours close to the middle', () => {
    const pans = (picked: string[]) =>
      voicesAt(song({ mode: 'choose', picked }), 0, ALWAYS_ON).map((voice) => voice.pan)
    const [chile, japan] = ['Chile', 'Japan'].map((name) => {
      return allLights().find((light) => light.country === name)!
    })
    expect(pans([chile!.id, japan!.id])).toEqual([-0.8, 0.8])
    expect(pans([chile!.id])).toEqual([0])
  })

  test('the boat hears different lights along the way and comes back', () => {
    const trip = song({ mode: 'sail' })
    const length = tripLength(trip.route)
    const heardAt = (time: number) => voicesAt(trip, time, ALWAYS_ON).map((v) => v.light.id)
    expect(heardAt(0)).not.toEqual(heardAt(length / 2))
    expect(heardAt(2 * length)).toEqual(heardAt(0))
  })

  test('at sunset the lights come on one by one, the first one right away', () => {
    const picked = song().picked
    const entrances = sunsetEntrances(picked, new Date('2026-12-26T12:00:00Z'))
    const times = [...entrances.values()]
    expect(Math.min(...times)).toBe(0)
    expect(new Set(times).size).toBeGreaterThan(3)
    const last = picked.find((id) => entrances.get(id) === Math.max(...times))!
    const early = notesBetween(song({ mode: 'choose', atSunset: true }), entrances, 0, 40)
    expect(early.some((note) => note.light?.id === last)).toBe(false)
  })
})

describe('the clock', () => {
  test('light seconds go by faster at a higher speed, without a jump when it changes', () => {
    let real = 10
    const clock = new LightClock(() => real, 3)
    real = 12
    expect(clock.now()).toBe(6)
    clock.setSpeed(1)
    expect(clock.now()).toBe(6)
    real = 15
    expect(clock.now()).toBe(9)
    expect(clock.realTimeOf(10)).toBe(16)
  })
})

describe('MIDI files', () => {
  test('a file has a track for the tempo and one for each light, and every note ends', () => {
    const choose = song({ mode: 'choose', airports: true })
    choose.picked.push(allLights().find((light) => light.kind === 'airport')!.id)
    const notes = wholeSong(choose, ALWAYS_ON)
    const file = readMidi(midiFile(notes, 90, 'Tést'))
    const band = new Set(notes.filter((note) => !note.light).map((note) => note.track))
    expect(band).toEqual(new Set(['Drums', 'Bass', 'Keys']))
    expect(file.tracks).toHaveLength(1 + choose.picked.length + band.size)
    expect(file.beatLength).toBe(480)
    const events = file.tracks.flat()
    const count = (kind: number) => events.filter((event) => event.status >> 4 === kind).length
    expect(count(9)).toBe(notes.length)
    expect(count(8)).toBe(notes.length)
    // 32 bars of four beats
    expect(Math.max(...events.map((event) => event.tick))).toBeLessThanOrEqual(33 * 4 * 480)
  })
})

/** Reads just enough of a MIDI file to check it, and fails if the lengths in it don't add up. */
function readMidi(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer)
  const name = (at: number) => String.fromCharCode(...bytes.slice(at, at + 4))
  expect(name(0)).toBe('MThd')
  const tracks: { tick: number; status: number }[][] = []
  let at = 14
  while (at < bytes.length) {
    expect(name(at)).toBe('MTrk')
    const end = at + 8 + view.getUint32(at + 4)
    at += 8
    let tick = 0
    const events: { tick: number; status: number }[] = []
    const number = () => {
      let value = 0
      while (bytes[at]! & 0x80) value = (value << 7) | (bytes[at++]! & 0x7f)
      return (value << 7) | bytes[at++]!
    }
    while (at < end) {
      tick += number()
      const status = bytes[at++]!
      if (status === 0xff) {
        at++
        const length = number()
        at += length
      } else at += status >> 4 === 0xc ? 1 : 2
      events.push({ tick, status })
    }
    expect(at).toBe(end)
    tracks.push(events)
  }
  expect(tracks).toHaveLength(view.getUint16(10))
  return { tracks, beatLength: view.getUint16(12) }
}

test('the nearest note of a chord is never more than half an octave away', () => {
  for (let pitch = 40; pitch < 90; pitch++)
    for (const { chords } of Object.values(GENRES))
      for (const chord of chords)
        expect(Math.abs(nearestInChord(pitch, chord) - pitch)).toBeLessThan(4)
})
