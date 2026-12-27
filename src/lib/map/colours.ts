import type { Light } from '../lights/light.ts'

/** The real colours of the lights, the same in every genre. As red, green and blue, so that they can fade out. */
export const GLOW: Record<Light['colour'], string> = {
  white: '255, 244, 210',
  red: '255, 90, 77',
  green: '70, 240, 146',
  yellow: '255, 216, 61',
  radio: '150, 200, 255',
}

export const colourOf = (light: Light) => `rgb(${GLOW[light.colour]})`

export const LABELS = "'Barlow Semi Condensed', 'Arial Narrow', sans-serif"
