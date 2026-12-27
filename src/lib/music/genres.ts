import type { Timing } from '../lights/pattern.ts'
import type { Drum, Kit } from './drums.ts'
import { chordsNamed, type Chord } from './harmony.ts'
import type { Space } from './room.ts'
import type { Sound } from './sounds.ts'
import type { Part, Tracks } from './track.ts'
import { AMBIENT, DARK, DREAMY } from './tracks/ambient.ts'
import { CHIPTUNE } from './tracks/chiptune.ts'
import { DNB } from './tracks/dnb.ts'
import { DUB } from './tracks/dub.ts'
import { FUNK } from './tracks/funk.ts'
import { HIPHOP } from './tracks/hiphop.ts'
import { HOUSE } from './tracks/house.ts'
import { LOFI } from './tracks/lofi.ts'
import { METAL } from './tracks/metal.ts'
import { SYNTHWAVE } from './tracks/synthwave.ts'

/** What a light can play. Every genre has its own sound for each of these, so a link works in all of them. */
export type Tune = 'bell' | 'pluck' | 'marimba' | 'pad' | 'bass'

interface Player {
  name: string
  sound: Sound
  /** The lowest and the highest note, if the sound only works in a part of the keyboard. */
  range?: [number, number]
}

/** What the lights sound like, where they play, and the backing tracks that go with them. */
interface Genre {
  name: string
  timing: Omit<Timing, 'inTime'>
  lights: Record<Tune, Player>
  kit: Kit
  space: Omit<Space, 'volume'>
  tracks: Tracks
}

/** A genre together with one of its backing tracks: all that is needed to play. */
export interface Arrangement {
  beatsPerMinute: number
  chords: Chord[]
  chordBars: number
  timing: Omit<Timing, 'inTime'>
  lights: Record<Tune, Player>
  kit: Kit
  drums: Partial<Record<Drum, string>>
  fill?: Partial<Record<Drum, string>>
  parts: Part[]
  /** How loud the band is next to the lights. */
  loudness: number
  space: Space
}

/** Each light plays in its own time. */
const LONELY: Genre = {
  name: 'Ambient',
  timing: { grid: 0.5, shift: 0, swing: 0 },
  lights: {
    bell: { name: 'Bell', sound: 'bell' },
    pluck: { name: 'Pluck', sound: 'pluck' },
    marimba: { name: 'Marimba', sound: 'marimba' },
    pad: { name: 'Pad', sound: 'pad' },
    bass: { name: 'Bass', sound: 'bass' },
  },
  kit: 'soft',
  space: { walls: 'hall', echo: 0.55 },
  tracks: AMBIENT,
}

export const GENRES = {
  hiphop: {
    name: 'Hip hop',
    timing: { grid: 1, shift: 0, swing: 0.3 },
    lights: {
      bell: { name: 'Vibraphone', sound: 'vibes', range: [60, 81] },
      pluck: { name: 'Jazz guitar', sound: 'cleanGuitar', range: [52, 74] },
      marimba: { name: 'Electric piano', sound: 'electricPiano', range: [57, 76] },
      pad: { name: 'Horns', sound: 'horns' },
      bass: { name: 'Upright bass', sound: 'uprightBass' },
    },
    kit: 'dusty',
    space: { walls: 'room', echo: 0.35, crackle: 0.5, tone: 9000 },
    tracks: HIPHOP,
  },

  lofi: {
    name: 'Lo-fi',
    timing: { grid: 1, shift: 0, swing: 0.32 },
    lights: {
      bell: { name: 'Music box', sound: 'musicBox', range: [69, 88] },
      pluck: { name: 'Nylon guitar', sound: 'nylonGuitar', range: [52, 74] },
      marimba: { name: 'Kalimba', sound: 'kalimba', range: [60, 79] },
      pad: { name: 'Tape strings', sound: 'tapeStrings' },
      bass: { name: 'Soft bass', sound: 'bass' },
    },
    kit: 'dusty',
    space: { walls: 'room', echo: 0.5, crackle: 1, tone: 5200 },
    tracks: LOFI,
  },

  funk: {
    name: 'Funk',
    timing: { grid: 1, shift: 0, swing: 0.12 },
    lights: {
      bell: { name: 'Clavinet', sound: 'clavinet', range: [55, 74] },
      pluck: { name: 'Wah guitar', sound: 'wahGuitar', range: [59, 76] },
      marimba: { name: 'Organ', sound: 'organ', range: [60, 79] },
      pad: { name: 'Horns', sound: 'horns' },
      bass: { name: 'Slap bass', sound: 'slapBass' },
    },
    kit: 'break',
    space: { walls: 'room', echo: 0.3 },
    tracks: FUNK,
  },

  house: {
    name: 'House',
    timing: { grid: 1, shift: 0, swing: 0.08 },
    lights: {
      bell: { name: 'Piano', sound: 'housePiano', range: [57, 79] },
      pluck: { name: 'Synth stab', sound: 'stab', range: [55, 74] },
      marimba: { name: 'Marimba', sound: 'marimba', range: [57, 79] },
      pad: { name: 'Strings', sound: 'strings' },
      bass: { name: 'Organ bass', sound: 'organBass' },
    },
    kit: 'club',
    space: { walls: 'room', echo: 0.45, pump: 0.55 },
    tracks: HOUSE,
  },

  dnb: {
    name: 'Drum & bass',
    timing: { grid: 2, shift: 0, swing: 0 },
    lights: {
      bell: { name: 'Glass bell', sound: 'glassBell', range: [65, 84] },
      pluck: { name: 'Rave stab', sound: 'stab', range: [55, 72] },
      marimba: { name: 'Pluck', sound: 'synthPluck', range: [60, 79] },
      pad: { name: 'Dark pad', sound: 'pad' },
      bass: { name: 'Reese bass', sound: 'reese' },
    },
    kit: 'break',
    space: { walls: 'hall', echo: 0.4 },
    tracks: DNB,
  },

  synthwave: {
    name: 'Synthwave',
    timing: { grid: 1, shift: 0, swing: 0 },
    lights: {
      bell: { name: 'Glass bell', sound: 'glassBell', range: [64, 86] },
      pluck: { name: 'Synth pluck', sound: 'synthPluck', range: [57, 79] },
      marimba: { name: 'Poly synth', sound: 'polySynth', range: [57, 76] },
      pad: { name: 'Strings', sound: 'strings' },
      bass: { name: 'Analog bass', sound: 'analogBass' },
    },
    kit: 'gated',
    space: {
      walls: 'hall',
      echo: 0.45,
      pump: 0.35,
      delay: { beats: 0.75, feedback: 0.3, level: 0.22 },
    },
    tracks: SYNTHWAVE,
  },

  dub: {
    name: 'Dub',
    // The lights fall between the beats, as the guitar does.
    timing: { grid: 2, shift: 1, swing: 0.18 },
    lights: {
      bell: { name: 'Melodica', sound: 'melodica', range: [64, 81] },
      pluck: { name: 'Skank guitar', sound: 'skank', range: [57, 74] },
      marimba: { name: 'Organ', sound: 'organ', range: [57, 74] },
      pad: { name: 'Horns', sound: 'horns' },
      bass: { name: 'Dub bass', sound: 'sub' },
    },
    kit: 'roots',
    space: {
      walls: 'room',
      echo: 0.4,
      delay: { beats: 0.75, feedback: 0.55, level: 0.5 },
    },
    tracks: DUB,
  },

  metal: {
    name: 'Metal',
    timing: { grid: 1, shift: 0, swing: 0 },
    lights: {
      bell: { name: 'Lead guitar', sound: 'leadGuitar', range: [64, 83] },
      pluck: { name: 'Palm mutes', sound: 'chug', range: [40, 55] },
      marimba: { name: 'Tapping', sound: 'tapping', range: [71, 88] },
      pad: { name: 'Power chords', sound: 'powerChord' },
      bass: { name: 'Dirty bass', sound: 'dirtyBass' },
    },
    kit: 'heavy',
    space: { walls: 'room', echo: 0.28 },
    tracks: METAL,
  },

  chiptune: {
    name: 'Chiptune',
    timing: { grid: 1, shift: 0, swing: 0 },
    lights: {
      bell: { name: 'Square', sound: 'square', range: [67, 88] },
      pluck: { name: 'Thin pulse', sound: 'thinPulse', range: [64, 84] },
      marimba: { name: 'Triangle', sound: 'triangle', range: [67, 88] },
      pad: { name: 'Soft pulse', sound: 'softPulse' },
      bass: { name: 'Chip bass', sound: 'chipBass' },
    },
    kit: 'chip',
    space: { walls: 'room', echo: 0.12 },
    tracks: CHIPTUNE,
  },

  ambient: LONELY,

  // The first version had moods instead of genres. Songs from then keep their chords, but nobody can choose these.
  dark: { ...LONELY, tracks: DARK },
  dreamy: { ...LONELY, tracks: DREAMY },
} satisfies Record<string, Genre>

export type GenreId = keyof typeof GENRES

export const genreOf = (id: GenreId): Genre => GENRES[id]
export const isGenre = (text: string): text is GenreId => Object.hasOwn(GENRES, text)

/** The ones to choose from. */
export const GENRE_IDS: GenreId[] = (Object.keys(GENRES) as GenreId[]).filter(
  (id) => id !== 'dark' && id !== 'dreamy',
)

export const isTrack = (genre: GenreId, text: string) => Object.hasOwn(genreOf(genre).tracks, text)
export const firstTrack = (genre: GenreId) => Object.keys(genreOf(genre).tracks)[0]!

const arrangements = new Map<string, Arrangement>()

export function arrangementOf({ genre, track }: { genre: GenreId; track: string }): Arrangement {
  const name = `${genre} ${track}`
  if (!arrangements.has(name)) arrangements.set(name, arrange(genreOf(genre), track))
  return arrangements.get(name)!
}

function arrange({ timing, lights, kit, space, tracks }: Genre, id: string): Arrangement {
  const { chords, swing = timing.swing, volume, space: changes, ...track } = tracks[id]!
  return {
    lights,
    kit,
    ...track,
    chords: chordsNamed(chords),
    timing: { ...timing, swing },
    space: { ...space, volume, ...changes },
  }
}

export const hasBand = ({ parts }: Arrangement) => parts.length > 0
