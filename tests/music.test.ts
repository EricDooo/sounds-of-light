import { describe, expect, test } from 'bun:test'
import {
  notesBetween,
  sunsetEntrances,
  tripLength,
  voicesAt,
  wholeSong,
} from '../src/lib/hearing.ts'
import { allLights } from '../src/lib/lights/world.ts'
import { MOODS, nearestInChord, type Mood } from '../src/lib/music/harmony.ts'
import { INSTRUMENTS } from '../src/lib/music/instruments.ts'
import { LightClock } from '../src/lib/music/light-clock.ts'
import { midiFile } from '../src/lib/music/midi.ts'
import { MOST_LIGHTS, starterSong, type Song } from '../src/lib/song.ts'
import './open-world.ts'

const ALWAYS_ON = new Map<string, number>()
const song = (changes: Partial<Song> = {}): Song => ({ ...starterSong(), ...changes })

describe('songs', () => {
  test('playing in small pieces gives the same notes as playing it all at once', () => {
    const choose = song({ mode: 'choose' })
    const pieces = []
    for (let time = 0; time < 60; time += 0.25)
      pieces.push(...notesBetween(choose, ALWAYS_ON, time, time + 0.25))
    const key = (note: { time: number; light: { id: string } }) => `${note.time} ${note.light.id}`
    const whole = notesBetween(choose, ALWAYS_ON, 0, 60)
    expect(whole.length).toBeGreaterThan(20)
    expect(pieces.map(key).sort()).toEqual(whole.map(key).sort())
  })

  test('every note belongs to the chord of the moment, in every mood', () => {
    for (const mood of Object.keys(MOODS) as Mood[]) {
      for (const { pitch, instrument, time } of notesBetween(song({ mood }), ALWAYS_ON, 0, 64)) {
        if (INSTRUMENTS[instrument].isDrum) continue
        const chord = MOODS[mood].chords[Math.floor(time / 16) % 4]!
        expect(chord).toContain(pitch % 12)
      }
    }
  })

  test('in time, every note sits on a half second of light time', () => {
    const notes = notesBetween(song(), ALWAYS_ON, 0, 64)
    expect(notes.every((note) => (note.time * 2) % 1 === 0)).toBe(true)
    const loose = notesBetween(song({ mode: 'choose', inTime: false }), ALWAYS_ON, 0, 64)
    expect(loose.some((note) => (note.time * 2) % 1 !== 0)).toBe(true)
  })

  test('muted lights are silent and quieter ones are softer', () => {
    const [first, second] = song().picked as [string, string]
    const quiet = song({ mode: 'choose', muted: [first], volumes: { [second]: 50 } })
    const notes = notesBetween(quiet, ALWAYS_ON, 0, 64)
    expect(notes.some((note) => note.light.id === first)).toBe(false)
    expect(
      Math.max(...notes.filter((n) => n.light.id === second).map((n) => n.loudness)),
    ).toBeLessThan(0.45)
  })
})

describe('listening', () => {
  test('the ring hears only what is inside it, the nearest first, and not too many', () => {
    const voices = voicesAt(song({ ring: { place: [-6.05, 56.55], radius: 140 } }), 0, ALWAYS_ON)
    expect(voices).toHaveLength(MOST_LIGHTS)
    expect(voices.map((v) => v.loudness)).toEqual(
      voices.map((v) => v.loudness).sort((a, b) => b - a),
    )
    expect(voicesAt(song({ ring: { place: [-9, 60], radius: 15 } }), 0, ALWAYS_ON)).toHaveLength(0)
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
    expect(early.some((note) => note.light.id === last)).toBe(false)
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
    expect(file.tracks).toHaveLength(1 + choose.picked.length)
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
    for (const { chords } of Object.values(MOODS))
      for (const chord of chords)
        expect(Math.abs(nearestInChord(pitch, chord) - pitch)).toBeLessThan(4)
})
