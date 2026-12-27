import type { GenreId } from './music/genres.ts'

export type Texture =
  'plain' | 'bricks' | 'grain' | 'dots' | 'hatching' | 'grid' | 'scratches' | 'pixels'

/** How the page and the map look in a genre. It is always night, or the lights wouldn't show. */
export interface Look {
  sea: string
  /** Bands around the land, the widest first. */
  shallows: { width: number; colour: string }[]
  land: string
  shore: string
  texture: Texture
  /** The lines or dots of the texture. */
  grain: string
  /** Behind the lists and buttons. */
  panel: string
  ink: string
  /** For words that matter less. */
  soft: string
  accent: string
  /** Words on the accent colour. */
  onAccent: string
  lettering: {
    family: string
    /** Typefaces of the same size can look very different in size. In pixels, for the title and in the menu. */
    title: number
    label: number
  }
}

const AMBIENT: Look = {
  sea: '#0b1b2c',
  shallows: [
    { width: 26, colour: '#0e2235' },
    { width: 12, colour: '#12293f' },
  ],
  land: '#1a3850',
  shore: '#6d9fbd',
  texture: 'plain',
  grain: '#1a3850',
  panel: '#081522',
  ink: '#eef6fb',
  soft: '#9fbccf',
  accent: '#c3e6fa',
  onAccent: '#081522',
  lettering: { family: 'Gruppo', title: 44, label: 22 },
}

export const LOOKS: Record<GenreId, Look> = {
  hiphop: {
    sea: '#16110f',
    shallows: [
      { width: 24, colour: '#1f1714' },
      { width: 11, colour: '#2a1d18' },
    ],
    land: '#6b3022',
    shore: '#e08a63',
    texture: 'bricks',
    grain: '#50231a',
    panel: '#0f0b0a',
    ink: '#fbf1ea',
    soft: '#c9aa9b',
    accent: '#4fcdf7',
    onAccent: '#0f0b0a',
    lettering: { family: 'Sedgwick Ave Display', title: 50, label: 25 },
  },
  lofi: {
    sea: '#2a2140',
    shallows: [
      { width: 30, colour: '#33284a' },
      { width: 14, colour: '#3f3054' },
    ],
    land: '#644766',
    shore: '#dba5a5',
    texture: 'grain',
    grain: '#77587a',
    panel: '#211a33',
    ink: '#fdf1ea',
    soft: '#c9b4cc',
    accent: '#ffb795',
    onAccent: '#2a1a2c',
    lettering: { family: 'Gaegu', title: 50, label: 27 },
  },
  funk: {
    sea: '#2b110b',
    shallows: [
      { width: 46, colour: '#5c1f10' },
      { width: 30, colour: '#97380f' },
      { width: 14, colour: '#d8741a' },
    ],
    land: '#421a10',
    shore: '#f9d28c',
    texture: 'plain',
    grain: '#421a10',
    panel: '#1f0c08',
    ink: '#fff2de',
    soft: '#dfb291',
    accent: '#ff8a24',
    onAccent: '#260d06',
    lettering: { family: 'Shrikhand', title: 42, label: 23 },
  },
  house: {
    sea: '#0a114a',
    shallows: [
      { width: 24, colour: '#0d165c' },
      { width: 11, colour: '#111d72' },
    ],
    land: '#1b2fc0',
    shore: '#8c9fff',
    texture: 'dots',
    grain: '#3a50e6',
    panel: '#070c38',
    ink: '#f5f6ff',
    soft: '#b0b9f3',
    accent: '#fff04f',
    onAccent: '#070c38',
    lettering: { family: 'Unbounded', title: 32, label: 17 },
  },
  dnb: {
    sea: '#0e120d',
    shallows: [
      { width: 24, colour: '#141a12' },
      { width: 11, colour: '#1b2317' },
    ],
    land: '#2b3523',
    shore: '#a3ba62',
    texture: 'hatching',
    grain: '#3d4b30',
    panel: '#090c08',
    ink: '#f2f7e8',
    soft: '#adb99e',
    accent: '#c6fb35',
    onAccent: '#10140a',
    lettering: { family: 'Saira Stencil One', title: 42, label: 20 },
  },
  synthwave: {
    sea: '#15062f',
    shallows: [
      { width: 24, colour: '#23093f' },
      { width: 10, colour: '#3f0d55' },
    ],
    land: '#2d0f5c',
    shore: '#ff57b5',
    texture: 'grid',
    grain: '#5a2a9c',
    panel: '#0f0423',
    ink: '#fdedff',
    soft: '#c4a8e6',
    accent: '#3fe3f2',
    onAccent: '#0f0423',
    lettering: { family: 'Monoton', title: 38, label: 14 },
  },
  dub: {
    sea: '#0b2216',
    shallows: [
      { width: 52, colour: '#0f2d1d' },
      { width: 36, colour: '#143a24' },
      { width: 20, colour: '#1a492c' },
      { width: 8, colour: '#22603a' },
    ],
    land: '#2a7040',
    shore: '#f0c945',
    texture: 'plain',
    grain: '#2a7040',
    panel: '#07180f',
    ink: '#fbf6df',
    soft: '#adcdab',
    accent: '#ffcf3d',
    onAccent: '#0b2216',
    lettering: { family: 'Rammetto One', title: 38, label: 20 },
  },
  metal: {
    sea: '#0b0b0c',
    shallows: [
      { width: 22, colour: '#101012' },
      { width: 10, colour: '#171719' },
    ],
    land: '#232326',
    shore: '#cbc5b8',
    texture: 'scratches',
    grain: '#3a3a3e',
    panel: '#060607',
    ink: '#f1eee8',
    soft: '#a8a49c',
    accent: '#d9231c',
    onAccent: '#ffffff',
    lettering: { family: 'New Rocker', title: 46, label: 23 },
  },
  chiptune: {
    sea: '#102a14',
    shallows: [
      { width: 24, colour: '#17381a' },
      { width: 10, colour: '#204a20' },
    ],
    land: '#356935',
    shore: '#93b41f',
    texture: 'pixels',
    grain: '#356935',
    panel: '#0a1d0d',
    ink: '#e9f7b8',
    soft: '#a5c267',
    accent: '#cbe63f',
    onAccent: '#0a1d0d',
    lettering: { family: 'Press Start 2P', title: 24, label: 11 },
  },
  ambient: AMBIENT,
  dark: AMBIENT,
  dreamy: AMBIENT,
}

/** The colours and the lettering as variables for the styles of the page. */
export function styleOf({ lettering, ...look }: Look): string {
  const { sea, land, shore, panel, ink, soft, accent, onAccent, grain } = look
  const colours = { sea, land, shore, panel, ink, soft, accent, 'on-accent': onAccent, grain }
  return [
    ...Object.entries(colours).map(([name, colour]) => `--${name}: ${colour}`),
    `--lettering: '${lettering.family}', 'Barlow Semi Condensed', sans-serif`,
    `--title-size: ${lettering.title}px`,
    `--label-size: ${lettering.label}px`,
  ].join('; ')
}
