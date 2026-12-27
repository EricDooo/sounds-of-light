import { describe, expect, test } from 'bun:test'
import { ALL_COASTS, COASTS } from '../src/lib/lights/coasts.ts'
import { View } from '../src/lib/map/view.ts'

const MARGINS = { top: 24, bottom: 8, side: 10 }

function viewOf(width: number, height: number): View {
  const view = new View()
  view.width = width
  view.height = height
  view.fit(COASTS.scotland.bounds, MARGINS)
  return view
}

describe('the view', () => {
  test('a whole coast fits in the window', () => {
    for (const { bounds } of ALL_COASTS) {
      const view = viewOf(900, 700)
      view.fit(bounds, MARGINS)
      const [west, south, east, north] = bounds
      const [left, top] = view.toScreen([west, north])
      const [right, bottom] = view.toScreen([east, south])
      expect(left).toBeGreaterThanOrEqual(MARGINS.side - 0.01)
      expect(top).toBeGreaterThanOrEqual(MARGINS.top - 0.01)
      expect(right).toBeLessThanOrEqual(900 - MARGINS.side + 0.01)
      expect(bottom).toBeLessThanOrEqual(700 - MARGINS.bottom + 0.01)
    }
  })

  test('a map without a size yet can still be drawn', () => {
    expect(viewOf(0, 0).pixelsPerKm(56)).toBeGreaterThan(0)
  })

  test('a point on the screen and its place on the map go back and forth', () => {
    const view = viewOf(900, 700)
    view.move(40, -25)
    const [x, y] = view.toScreen(view.toPlace(123, 456))
    expect(x).toBeCloseTo(123)
    expect(y).toBeCloseTo(456)
  })

  test('zooming keeps the place under the mouse where it is', () => {
    const view = viewOf(900, 700)
    const before = view.toPlace(200, 300)
    view.zoom(3, 200, 300)
    const [x, y] = view.toScreen(before)
    expect(x).toBeCloseTo(200)
    expect(y).toBeCloseTo(300)
  })
})
