import { describe, expect, test } from 'bun:test'
import { guessTimings, readTimings } from '../src/lib/lights/chart.ts'
import { morsePattern, toMorse } from '../src/lib/lights/morse.ts'
import { fromDurations, isLit, onTheBeat, phaseAt } from '../src/lib/lights/pattern.ts'
import { sunsetAt } from '../src/lib/lights/sunset.ts'
import { allLights, lightsAround } from '../src/lib/lights/world.ts'
import './open-world.ts'

describe('charts', () => {
  test('exact timings are read, however they are written', () => {
    expect(readTimings('0.3+(2.7)')).toEqual([0.3, 2.7])
    expect(readTimings('00.3+(02.2)')).toEqual([0.3, 2.2])
    expect(readTimings('0.3+(2.7),0.3+(8.7)')).toEqual([0.3, 2.7, 0.3, 8.7])
  })

  test('timings that make no sense are refused', () => {
    expect(readTimings('')).toBeNull()
    expect(readTimings('5')).toBeNull()
    expect(readTimings('(3)+1')).toBeNull()
  })

  test.each([
    ['Fl', '3', 30, 3],
    ['Fl', '2+1', 20, 3],
    ['Oc', '2', 12, 2],
    ['Iso', '', 4, 1],
    ['Q', '', 0, 1],
    ['VQ', '6', 10, 6],
    ['Mo', 'A', 8, 2],
  ])(
    '%s(%s) every %d seconds gets %d flashes and the right length',
    (character, group, period, count) => {
      const pattern = fromDurations(guessTimings({ character, group, period })!)
      expect(pattern.flashes).toHaveLength(count)
      if (period) expect(pattern.length).toBeCloseTo(period)
    },
  )

  test('an occulting light is on most of the time', () => {
    const [light, dark] = guessTimings({ character: 'Oc', group: '', period: 6 })!
    expect(light).toBeGreaterThan(dark!)
  })
})

describe('patterns', () => {
  test('flashes move to the nearest half second', () => {
    const { length, flashes } = onTheBeat(fromDurations([0.3, 2.9, 0.3, 11.6]))
    expect(length).toBe(15)
    expect(flashes.map((flash) => flash.start)).toEqual([0, 3])
  })

  test('a light is lit during its flash only, before and after the start of a song', () => {
    const pattern = fromDurations([1, 3])
    const litAt = (time: number) => isLit(pattern, phaseAt(pattern, 0, time))
    expect([0, 0.9, 1.1, 3.9, 4.1, -3.5, -1].map(litAt)).toEqual([
      true,
      true,
      false,
      false,
      true,
      true,
      false,
    ])
  })
})

describe('airport beacons', () => {
  test('Toronto is the riff of YYZ, five beats long', () => {
    expect(toMorse('YYZ')).toBe('-.-- -.-- --..')
    expect(morsePattern('YYZ').length / 0.5).toBe(20)
  })
})

describe('sunset', () => {
  test.each([
    ['Edinburgh in winter', -3.19, 55.95, '2026-12-26T12:00:00Z', '2026-12-26T15:43:00Z'],
    ['Edinburgh in summer', -3.19, 55.95, '2026-06-21T12:00:00Z', '2026-06-21T21:02:00Z'],
    ['Brest in spring', -4.49, 48.39, '2026-03-20T12:00:00Z', '2026-03-20T18:30:00Z'],
  ])('%s', (_, longitude, latitude, day, expected) => {
    const sunset = sunsetAt(longitude, latitude, new Date(day))!
    expect(Math.abs(sunset.getTime() - Date.parse(expected))).toBeLessThan(4 * 60_000)
  })

  test('the sun does not set in the arctic summer', () => {
    expect(sunsetAt(25, 71, new Date('2026-06-21T12:00:00Z'))).toBeNull()
  })
})

describe('the data', () => {
  test('every light has a different id, a name and a pattern that can be played', () => {
    const lights = allLights()
    expect(lights.length).toBeGreaterThan(8000)
    expect(new Set(lights.map((light) => light.id)).size).toBe(lights.length)
    // One expectation for each kind of mistake is much faster than several for each light.
    const wrong = lights.filter(
      ({ id, name, country, pattern, beatPattern, pitch }) =>
        !/^[nwra][0-9a-z]+$/.test(id) || // links depend on this
        name.length < 1 ||
        !country ||
        !pattern.flashes.length ||
        beatPattern.length % 0.5 !== 0 ||
        !(pitch >= 40 && pitch <= 90),
    )
    expect(wrong).toEqual([])
  })

  test.each([
    ['Hornbjarg', 'Iceland', '2 flashes every 20 s'],
    ['Cape Agulhas', 'South Africa', '1 flash every 5 s'],
    ['Eddystone', 'United Kingdom', '2 flashes every 10 s'],
    ['Fastnet Rock', 'Ireland', '1 flash every 5 s'],
    ['Pigeon Point', 'United States of America', '1 flash every 10 s'],
    ['Le Stiff', 'France', '2 flashes every 20 s'],
  ])('%s is in %s and has %s', (name, country, description) => {
    expect(allLights().find((light) => light.name === name)).toMatchObject({ country, description })
  })

  test('longitudes are counted the way the map does it', () => {
    const outside = allLights().filter(({ longitude }) => longitude < -169 || longitude >= 191)
    expect(outside).toEqual([])
  })

  test('the nearest lights are found, also from the other side of the date line', () => {
    const around = lightsAround([-1.98, 56.43], 60) // Bell Rock
    expect(around.length).toBeGreaterThan(5)
    expect(around.map((a) => a.distance)).toEqual(
      around.map((a) => a.distance).sort((a, b) => a - b),
    )
    const fiji = lightsAround([178.4, -18.15], 60).length
    expect(fiji).toBeGreaterThan(0)
    expect(lightsAround([178.4 - 360, -18.15], 60)).toHaveLength(fiji)
  })
})
