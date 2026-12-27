import { describe, expect, test } from 'bun:test'
import { guessTimings, readTimings } from '../src/lib/lights/chart.ts'
import { ALL_COASTS, ALL_LIGHTS, coastOf } from '../src/lib/lights/coasts.ts'
import { morsePattern, toMorse } from '../src/lib/lights/morse.ts'
import { fromDurations, isLit, onTheBeat, phaseAt } from '../src/lib/lights/pattern.ts'
import { sunsetAt } from '../src/lib/lights/sunset.ts'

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
    expect(new Set(ALL_LIGHTS.map((light) => light.id)).size).toBe(ALL_LIGHTS.length)
    for (const { name, id, pattern, beatPattern, pitch } of ALL_LIGHTS) {
      expect(name.length).toBeGreaterThan(1)
      expect(id).toMatch(/^[nwra][0-9a-z]+$/) // links depend on this
      expect(pattern.flashes.length).toBeGreaterThan(0)
      expect(beatPattern.length % 0.5).toBe(0)
      expect(pitch).toBeWithin(40, 90)
    }
  })

  test('the lights are where the map shows them', () => {
    for (const light of ALL_LIGHTS) {
      const [west, south, east, north] = coastOf(light).bounds
      expect(light.longitude).toBeWithin(west - 0.3, east + 0.3)
      expect(light.latitude).toBeWithin(south - 0.3, north + 0.3)
    }
    expect(ALL_COASTS.every((coast) => coast.land.length > 0)).toBe(true)
  })
})
