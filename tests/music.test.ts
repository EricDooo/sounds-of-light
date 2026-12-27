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
import { BEAT_GROUPS, beatOf, type BeatId } from '../src/lib/genres/beats.ts'
import type { Rhythm } from '../src/lib/genres/genre.ts'
import { firstTrack, GENRE_IDS, genreOf, GENRES, type GenreId } from '../src/lib/genres/index.ts'
import { arrangementOf, hasBand } from '../src/lib/music/arrangement.ts'
import { Crowd, type Ringing } from '../src/lib/music/crowd.ts'
import { isDrum, type Drum } from '../src/lib/music/drums.ts'
import {
  BEAT,
  chordAt,
  chordsNamed,
  intervalOf,
  nearestInChord,
  scaleOf,
} from '../src/lib/music/harmony.ts'
import { LightClock, speedOf } from '../src/lib/music/light-clock.ts'
import { midiFile } from '../src/lib/music/midi.ts'
import { DESTINATIONS, type DestinationId } from '../src/lib/places.ts'
import { readSong } from '../src/lib/sharing.ts'
import {
  asPlayed,
  balancedMix,
  LIGHTS,
  starterSong,
  USUAL_BAND,
  type Song,
} from '../src/lib/song.ts'
import './open-world.ts'

const ALWAYS_ON = new Map<string, number>()
const COASTS = Object.keys(DESTINATIONS) as DestinationId[]
const EVERY_GENRE = Object.keys(GENRES) as GenreId[]
const EVERY_TRACK = EVERY_GENRE.flatMap((genre) =>
  Object.keys(genreOf(genre).tracks).map((track) => ({ genre, track })),
)
const EVERY_BEAT = Object.values(BEAT_GROUPS).flatMap((beats) => Object.keys(beats) as BeatId[])
/** With its backing track on. */
const song = (changes: Partial<Song> = {}): Song => ({
  ...starterSong(),
  band: USUAL_BAND,
  ...(changes.genre && { track: firstTrack(changes.genre) }),
  ...changes,
})

/** Checks that every light with a drum flashes only where the beat has that drum. */
function expectOnTheirPlaces(alone: Song) {
  const arrangement = arrangementOf(alone)
  const { swing, triplets } = arrangement.timing
  // The four steps of a beat begin at 0, 4/3, 8/3 and 10/3 of a sixteenth if it is split into three.
  const stepAt = (time: number) =>
    triplets
      ? Math.floor((time + 1e-6) / BEAT) * 4 +
        [0, 4, 8, 10].indexOf(Math.round(((time + 1e-6) % BEAT) * 6))
      : Math.round(time * 2 - swing / 2)
  const voices = voicesAt(alone, 0, ALWAYS_ON)
  const drummers = voices.filter(({ instrument }) => isDrum(instrument))
  expect(drummers.length).toBeGreaterThan(0)
  for (const { light, instrument, places } of drummers) {
    const { steps, length } = places ?? arrangement.places[instrument as Drum]!
    const timing = timingOf(arrangement, true, { instrument, places })
    for (const { time } of flashesBetween(light, timing, 0, 32))
      expect(steps).toContain(stepAt(time) % length)
  }
  return { drummers, others: voices.filter((voice) => !drummers.includes(voice)) }
}

/** Whether the signs of a rhythm fit together. */
function expectReadable({ drums, fill, swing, triplets }: Partial<Rhythm>) {
  for (const line of Object.values({ ...drums, ...fill })) {
    expect(line).toMatch(/^[Xxo234. ]+$/)
    expect([16, 32]).toContain(line.replaceAll(' ', '').length)
    if (swing || triplets) expect(line).not.toMatch(/[234]/) // a roll needs a straight beat
  }
}

describe('songs', () => {
  test.each(EVERY_TRACK)(
    '$genre, $track: small pieces give the same notes as all at once',
    (style) => {
      const choose = song({ mode: 'choose', ...style })
      const pieces = []
      for (let time = 0; time < 60; time += 0.25)
        pieces.push(...notesBetween(choose, ALWAYS_ON, time, time + 0.25))
      const key = (note: Note) => `${note.time} ${note.track} ${note.sound} ${note.pitch}`
      const whole = notesBetween(choose, ALWAYS_ON, 0, 60)
      expect(whole.length).toBeGreaterThan(20)
      expect(pieces.map(key).sort()).toEqual(whole.map(key).sort())
    },
  )

  test.each(EVERY_TRACK)(
    '$genre, $track: the lights only play notes of the chord, and the band passes others quickly',
    (style) => {
      for (const note of notesBetween(song(style), ALWAYS_ON, 0, 128)) {
        if (isDrum(note.sound)) continue
        const fits = chordAt(arrangementOf(style), note.time).includes(note.pitch % 12)
        if (note.light) expect(fits).toBe(true)
        else expect(fits || note.length <= BEAT).toBe(true)
      }
    },
  )

  test.each(EVERY_TRACK)(
    '$genre, $track: in time, notes sit on a sixteenth, straight or late, or on a triplet',
    (style) => {
      const { swing: late, triplets } = arrangementOf(style).timing
      for (const { time } of notesBetween(song(style), ALWAYS_ON, 0, 128)) {
        if (triplets) {
          const sixth = (time / BEAT) * 6
          expect(sixth).toBeCloseTo(Math.round(sixth), 6)
          continue
        }
        const part = time * 2 - Math.floor(time * 2 + 1e-6)
        const inRoll = [1 / 2, 1 / 3, 2 / 3, 1 / 4, 3 / 4].some((at) => Math.abs(part - at) < 1e-6)
        if (inRoll && late === 0) continue
        const step = Math.round(time * 2 - late / 2)
        const expected = step % 2 ? step + late : step
        expect(time * 2).toBeCloseTo(expected, 6)
      }
    },
  )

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
  test('there are eighteen to choose from, and the old moods are not among them', () => {
    expect(GENRE_IDS).toHaveLength(18)
    expect(GENRE_IDS).not.toContain('dark')
  })

  test('each has ten backing tracks with names of their own, that all sound different', () => {
    const songs = GENRE_IDS.flatMap((genre) => {
      const tracks = Object.entries(genreOf(genre).tracks).filter(([track]) =>
        hasBand(arrangementOf({ genre, track })),
      )
      expect(tracks).toHaveLength(10)
      expect(new Set(tracks.map(([, { name }]) => name)).size).toBe(10)
      return tracks.map(([track]) =>
        JSON.stringify(notesBetween(song({ genre, track }), ALWAYS_ON, 0, 64)),
      )
    })
    expect(new Set(songs).size).toBe(songs.length)
  })

  test.each(EVERY_TRACK)(
    '$genre, $track: every line is a bar or two of signs that mean something',
    (style) => {
      const { drums, fill, parts, timing } = arrangementOf(style)
      expectReadable({ ...timing, drums, fill })
      for (const { plays, line } of parts) {
        expect(line).toMatch(
          plays === 'chords' || plays === 'arpeggio' ? /^[Xx. -]+$/ : /^[rRLsmabn2-7. -]+$/,
        )
        expect([16, 32]).toContain(line.replaceAll(' ', '').length)
      }
      // A MIDI file has a track for each name.
      expect(new Set(parts.map((part) => part.name)).size).toBe(parts.length)
    },
  )

  test('only the first track of ambient has no band', () => {
    const silent = EVERY_TRACK.filter((style) => !hasBand(arrangementOf(style)))
    expect(silent.map(({ genre, track }) => `${genre} ${track}`)).toEqual([
      'ambient lights',
      'dark lights',
      'dreamy lights',
    ])
  })

  test('chords are read from their names', () => {
    expect(chordsNamed('Bbmaj7 F#m Cb')).toEqual([
      [10, 2, 5, 9],
      [6, 9, 1],
      [11, 3, 6],
    ])
    expect(() => chordsNamed('Cwrong')).toThrow('Cwrong')
    expect(() => chordsNamed('H')).toThrow('H')
  })

  test('a line goes up from the root of its chord, along the scale of the track', () => {
    const chords = chordsNamed('Am C G7 E')
    const scale = scaleOf(chords)
    expect(scale).toEqual([0, 2, 4, 5, 7, 9, 11])
    const intervals = (signs: string, chord: number) =>
      [...signs].map((sign) => intervalOf(sign, chords[chord]!, scale))
    expect(intervals('Lrs2m34b567R', 0)).toEqual([-5, 0, 1, 2, 3, 3, 5, 6, 7, 8, 10, 12])
    expect(intervals('234567', 1)).toEqual([2, 4, 5, 7, 9, 11])
    expect(intervals('234567', 2)).toEqual([2, 4, 5, 7, 9, 10])
    expect(intervals('234567', 3)).toEqual([1, 4, 5, 7, 8, 10])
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

  test('without a backing track, hip hop has a beat from the lights on every coast', () => {
    for (const id of COASTS) {
      const alone = { ...starterSong(id), band: 0 }
      const notes = notesBetween(alone, ALWAYS_ON, -1e-3, 64)
      const steps = (sound: string) => [
        ...new Set(notes.filter((n) => n.sound === sound).map((n) => Math.round(n.time * 2) % 16)),
      ]
      expect(steps('kick').length).toBeGreaterThan(0)
      // The second and the fourth beat, and nowhere else
      expect(steps('snare').length).toBeGreaterThan(0)
      expect(steps('snare').every((step) => step === 4 || step === 12)).toBe(true)
      expect(notes.some((note) => !isDrum(note.sound) && note.sound !== 'boom')).toBe(true)
    }
  })

  test.each(EVERY_TRACK.filter(({ genre }) => genreOf(genre).keepsBeat))(
    '$genre, $track: without it, the lights hit its drums where it has them',
    (style) => {
      for (const id of COASTS) {
        const { drummers, others } = expectOnTheirPlaces({ ...starterSong(id), ...style, band: 0 })
        expect(others.length).toBeGreaterThanOrEqual(drummers.length)
      }
    },
  )

  test('two lights on one drum take turns, so house has a kick on every beat', () => {
    const { seats } = arrangementOf({ genre: 'house', track: 'piano', band: 0, inTime: true })
    const kicks = seats.filter(({ instrument }) => instrument === 'kick')
    expect(kicks.map(({ places }) => places!.steps)).toEqual([
      [0, 8],
      [4, 12],
    ])
  })

  test('the lights leave the beat to the backing track, to anyone who chose otherwise, and to real time', () => {
    const drums = (changes: Partial<Song>) =>
      voicesAt({ ...starterSong(), ...changes }, 0, ALWAYS_ON).filter((v) => isDrum(v.instrument))
    expect(drums({}).length).toBeGreaterThan(2)
    expect(drums({ band: 60 })).toEqual([])
    expect(drums({ realTime: true })).toEqual([])
    expect(drums({ inTime: false })).toEqual([])
    expect(drums({ genre: 'house', track: 'piano' }).length).toBeGreaterThan(2)
    expect(drums({ genre: 'house', track: 'piano', band: 60 })).toEqual([])
    expect(drums({ genre: 'jazz', track: firstTrack('jazz') })).toEqual([])
  })

  test('choosing an instrument for a light that keeps the beat leaves all others as they are', () => {
    const played = (instruments: Song['instruments']) =>
      voicesAt({ ...starterSong(), instruments }, 0, ALWAYS_ON).map((voice) => voice.instrument)
    const usual = voicesAt(starterSong(), 0, ALWAYS_ON)
    const snare = usual.findIndex(({ instrument }) => instrument === 'snare')
    const expected = usual.map(({ instrument }, i) => (i === snare ? 'bell' : instrument))
    expect(played({ [usual[snare]!.light.id]: 'bell' })).toEqual(expected)
  })

  test('a light flashes at the moment its note plays, in every genre', () => {
    for (const id of EVERY_GENRE) {
      for (const band of [0, USUAL_BAND]) {
        const style = arrangementOf({ genre: id, track: firstTrack(id), band, inTime: true })
        for (const light of allLights().slice(0, 300)) {
          const timing = timingOf(style, true, light)
          for (const { time } of flashesBetween(light, timing, 20, 60)) {
            expect(isLitAt(light, timing, time + 0.01)).toBe(true)
          }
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

describe('beats', () => {
  test('there are many kinds, all with a name of their own', () => {
    expect(EVERY_BEAT.length).toBeGreaterThan(50)
    expect(new Set(EVERY_BEAT).size).toBe(EVERY_BEAT.length)
    expect(new Set(EVERY_BEAT.map((id) => beatOf(id).name)).size).toBe(EVERY_BEAT.length)
    expect(new Set(EVERY_BEAT.map((id) => JSON.stringify(beatOf(id).drums))).size).toBe(
      EVERY_BEAT.length,
    )
  })

  test.each(EVERY_BEAT)('%s: its lines can be read', (id) => expectReadable(beatOf(id)))

  test.each(EVERY_BEAT)('%s: the lights play it on every coast and in every genre', (beat) => {
    for (const id of COASTS) expectOnTheirPlaces({ ...starterSong(id), beat })
    for (const genre of EVERY_GENRE) {
      const track = firstTrack(genre)
      for (const band of [0, ...(hasBand(arrangementOf({ genre, track })) ? [] : [USUAL_BAND])])
        expectOnTheirPlaces({ ...starterSong(), genre, track, band, beat })
    }
  })

  test.each(EVERY_BEAT)('%s: a backing track plays it instead of its own', (beat) => {
    const drumsOf = (changes: Partial<Song>) =>
      notesBetween(song({ beat, ...changes }), ALWAYS_ON, -1e-3, 31.9)
        .filter(({ track }) => track === 'Drums')
        .map(({ time, sound }) => `${time.toFixed(3)} ${sound}`)
        .sort()
    const hits = drumsOf({ genre: 'jazz' })
    expect(new Set(hits.map((hit) => hit.split(' ')[1]!))).toEqual(
      new Set(Object.keys(beatOf(beat).drums)),
    )
    expect(drumsOf({ genre: 'metal' })).toEqual(hits)
    expect(drumsOf({ genre: 'hiphop' })).toEqual(hits)
  })

  test('the tune and the chords stay the ones of the track', () => {
    const tune = (beat: Song['beat']) =>
      notesBetween(song({ genre: 'rock', beat }), ALWAYS_ON, -1e-3, 63.9)
        .filter(({ light, track }) => !light && track !== 'Drums')
        .map(({ time, pitch, sound }) => `${time} ${pitch} ${sound}`)
    expect(tune('techno')).toEqual(tune(''))
  })

  test('even one light plays it, and in real time nobody does', () => {
    const [light] = starterSong().picked as [string]
    const one: Song = { ...starterSong(), mode: 'choose', picked: [light], beat: 'reggaeton' }
    const played = (changes: Partial<Song>) =>
      voicesAt({ ...one, ...changes }, 0, ALWAYS_ON).filter((v) => isDrum(v.instrument))
    expect(played({})).toHaveLength(1)
    expect(played({ beat: '' })).toEqual([])
    expect(played({ realTime: true })).toEqual([])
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
    const wide = song({ ring: { place: [11, 57.6], radius: 140 } }) // between Denmark and Sweden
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

  test('airports join in only when asked, and no more than allowed', () => {
    const glasgow = song({ ring: { place: [-4.43, 55.87], radius: 60 } })
    const airports = (s: Song) =>
      voicesAt(s, 0, ALWAYS_ON).filter((v) => v.light.kind === 'airport')
    expect(airports(glasgow)).toHaveLength(0)
    expect(airports({ ...glasgow, airports: true })).toHaveLength(2)
    const wide = { ...glasgow, ring: { ...glasgow.ring, radius: 140 }, airports: true }
    expect(airports({ ...wide, mostAirports: 1 })).toHaveLength(1)
    expect(airports({ ...wide, mostAirports: 6 })).toHaveLength(6)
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

describe('a crowd of lights', () => {
  test('of too many notes at once, the one nearest to its end stops early', () => {
    const crowd = new Crowd()
    const stopped: number[] = []
    const ring = (start: number, end: number) => {
      const gain = { setValueAtTime() {}, linearRampToValueAtTime() {} }
      const source = { stop: () => stopped.push(end) }
      crowd.add({ start, end, gate: { gain }, sources: [source] } as unknown as Ringing)
    }
    for (let i = 0; i < 64; i++) ring(0, 10 + i)
    expect(stopped).toEqual([])
    ring(1, 5)
    expect(stopped).toEqual([10])
    ring(2, 90)
    expect(stopped).toEqual([10, 5])
    ring(80, 90) // all but one have ended by now
    expect(stopped).toEqual([10, 5])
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
    for (const style of EVERY_TRACK)
      for (const chord of arrangementOf(style).chords)
        expect(Math.abs(nearestInChord(pitch, chord) - pitch)).toBeLessThan(4)
})
