import type { Light } from '../lights/light.ts'

/** The colours of the map, which is drawn on a canvas and can't use the ones in app.css. */
export const SEA = '#042027'
export const SHALLOWS = [
  { width: 26, colour: '#06272e' },
  { width: 12, colour: '#082f36' },
]
export const LAND = '#0f3f41'
export const SHORE = '#3f8a82'
export const SEA_NAME = '#6fa39b'
export const INK = '#eef5ea'
export const ACCENT = '#ff6aa9'

/** Red, green and blue, so that they can fade out. */
export const GLOW: Record<Light['colour'], string> = {
  white: '255, 244, 210',
  red: '255, 90, 77',
  green: '70, 240, 146',
  yellow: '255, 216, 61',
  radio: '150, 200, 255',
}

export const colourOf = (light: Light) => `rgb(${GLOW[light.colour]})`
