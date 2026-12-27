import { STEP, type Flash, type Pattern } from './pattern.ts'

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const CODES =
  '.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --..'.split(
    ' ',
  )

/** "YYZ" becomes "-.-- -.-- --..". Anything that is not a letter is left out. */
export const toMorse = (text: string) =>
  [...text.toUpperCase()]
    .map((letter) => CODES[LETTERS.indexOf(letter)])
    .filter((code) => code !== undefined)
    .join(' ')

/**
 * The rhythm of a radio beacon that sends its code over and over. A dot is one step and a dash two, with no gaps,
 * which is how the Toronto beacon became the riff of "YYZ" by Rush.
 */
export function morsePattern(code: string): Pattern {
  const flashes: Flash[] = []
  let time = 0
  for (const symbol of toMorse(code).replaceAll(' ', '')) {
    const isDash = symbol === '-'
    flashes.push({ start: time, duration: STEP / 2, isDash })
    time += isDash ? 2 * STEP : STEP
  }
  return { length: time, flashes }
}
