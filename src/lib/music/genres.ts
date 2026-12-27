import type { Timing } from '../lights/pattern.ts'
import type { Drum, Kit } from './drums.ts'
import type { Chord } from './harmony.ts'
import type { Space } from './room.ts'
import type { Sound } from './sounds.ts'

/** What a light can play. Every genre has its own sound for each of these, so a link works in all of them. */
export type Tune = 'bell' | 'pluck' | 'marimba' | 'pad' | 'bass'

interface Player {
  name: string
  sound: Sound
  /** The lowest and the highest note, if the sound only works in a part of the keyboard. */
  range?: [number, number]
}

/** Someone in the band. The line has a sign for each sixteenth note: see band.ts. */
export interface Part {
  name: string
  sound: Sound
  plays: 'bass' | 'chords' | 'arpeggio'
  line: string
  loudness: number
  /** Recorded twice, once for each ear, as rock guitars are. */
  isDouble?: boolean
}

export interface Genre {
  name: string
  beatsPerMinute: number
  chords: Chord[]
  chordBars: number
  timing: Omit<Timing, 'inTime'>
  lights: Record<Tune, Player>
  kit: Kit
  /** What each drum does in a bar or two, and what changes in every eighth bar. */
  drums: Partial<Record<Drum, string>>
  fill?: Partial<Record<Drum, string>>
  parts: Part[]
  space: Space
}

/** Only the lights play, each in its own time. */
const AMBIENT: Genre = {
  name: 'Ambient',
  beatsPerMinute: 90,
  chords: [
    [2, 6, 9, 4],
    [11, 2, 6, 9],
    [7, 11, 2, 6],
    [9, 1, 4, 11],
  ],
  chordBars: 2,
  timing: { grid: 0.5, shift: 0, swing: 0 },
  lights: {
    bell: { name: 'Bell', sound: 'bell' },
    pluck: { name: 'Pluck', sound: 'pluck' },
    marimba: { name: 'Marimba', sound: 'marimba' },
    pad: { name: 'Pad', sound: 'pad' },
    bass: { name: 'Bass', sound: 'bass' },
  },
  kit: 'soft',
  drums: {},
  parts: [],
  space: { walls: 'hall', echo: 0.55, volume: 1 },
}

export const GENRES = {
  hiphop: {
    name: 'Hip hop',
    beatsPerMinute: 90,
    chords: [
      [2, 5, 9, 0],
      [10, 2, 5, 9],
      [7, 10, 2, 5],
      [9, 1, 4, 7],
    ],
    chordBars: 1,
    timing: { grid: 1, shift: 0, swing: 0.3 },
    lights: {
      bell: { name: 'Vibraphone', sound: 'vibes', range: [60, 81] },
      pluck: { name: 'Jazz guitar', sound: 'cleanGuitar', range: [52, 74] },
      marimba: { name: 'Electric piano', sound: 'electricPiano', range: [57, 76] },
      pad: { name: 'Horns', sound: 'horns' },
      bass: { name: 'Upright bass', sound: 'uprightBass' },
    },
    kit: 'dusty',
    drums: {
      kick: 'X.....x...X..... X..x..x...X..x..',
      snare: '....X.......X..o ....X..o....X...',
      hat: 'x.o.x.o.x.o.x.o. x.o.x.oox.o.x.o.',
    },
    fill: { kick: 'X.....x...X.X...', snare: '....X.......X.xX', open: '..............x.' },
    parts: [
      {
        name: 'Bass',
        sound: 'sub',
        plays: 'bass',
        line: 'r--...r-..r--.5- r--r..r-..5--.7-',
        loudness: 0.8,
      },
      {
        name: 'Keys',
        sound: 'electricPiano',
        plays: 'chords',
        line: 'x-----....x---..',
        loudness: 0.5,
      },
    ],
    space: { walls: 'room', echo: 0.35, volume: 1.08, crackle: 0.5, tone: 9000 },
  },

  lofi: {
    name: 'Lo-fi',
    beatsPerMinute: 75,
    chords: [
      [5, 9, 0, 4],
      [4, 7, 11, 2],
      [2, 5, 9, 0],
      [0, 4, 7, 11],
    ],
    chordBars: 1,
    timing: { grid: 1, shift: 0, swing: 0.32 },
    lights: {
      bell: { name: 'Music box', sound: 'musicBox', range: [69, 88] },
      pluck: { name: 'Nylon guitar', sound: 'nylonGuitar', range: [52, 74] },
      marimba: { name: 'Kalimba', sound: 'kalimba', range: [60, 79] },
      pad: { name: 'Tape strings', sound: 'tapeStrings' },
      bass: { name: 'Soft bass', sound: 'bass' },
    },
    kit: 'dusty',
    drums: {
      kick: 'X.......x.X.....',
      rim: '....X.......X..o',
      hat: 'x.x.x.x.x.x.x.xo',
    },
    fill: { rim: '....X.......X.oo', hat: 'x.x.x.x.x.x.....' },
    parts: [
      { name: 'Bass', sound: 'sub', plays: 'bass', line: 'r-----5-..r---..', loudness: 0.65 },
      {
        name: 'Keys',
        sound: 'electricPiano',
        plays: 'chords',
        line: 'x---------......',
        loudness: 0.55,
      },
    ],
    space: { walls: 'room', echo: 0.5, volume: 1.12, crackle: 1, tone: 5200 },
  },

  funk: {
    name: 'Funk',
    beatsPerMinute: 106,
    chords: [
      [4, 8, 11, 2],
      [4, 8, 11, 2],
      [9, 1, 4, 7],
      [4, 8, 11, 2],
    ],
    chordBars: 2,
    timing: { grid: 1, shift: 0, swing: 0.12 },
    lights: {
      bell: { name: 'Clavinet', sound: 'clavinet', range: [55, 74] },
      pluck: { name: 'Wah guitar', sound: 'wahGuitar', range: [59, 76] },
      marimba: { name: 'Organ', sound: 'organ', range: [60, 79] },
      pad: { name: 'Horns', sound: 'horns' },
      bass: { name: 'Slap bass', sound: 'slapBass' },
    },
    kit: 'break',
    drums: {
      kick: 'X.X...x...X..x..',
      snare: '....X..o.o..X..o',
      hat: 'x.xxx.xxx.xxx.x.',
      open: '..............x.',
    },
    fill: { kick: 'X.X...x...X.....', snare: '....X..o.oX.XxxX' },
    parts: [
      {
        name: 'Bass',
        sound: 'slapBass',
        plays: 'bass',
        line: 'r..R..r.5.7.r..R r..R..r.7.5.r.7.',
        loudness: 0.8,
      },
      { name: 'Guitar', sound: 'skank', plays: 'chords', line: '..x..xx...x..xx.', loudness: 0.42 },
    ],
    space: { walls: 'room', echo: 0.3, volume: 1.45 },
  },

  house: {
    name: 'House',
    beatsPerMinute: 124,
    chords: [
      [9, 0, 4, 7],
      [5, 9, 0, 4],
      [0, 4, 7, 11],
      [7, 11, 2, 4],
    ],
    chordBars: 2,
    timing: { grid: 1, shift: 0, swing: 0.08 },
    lights: {
      bell: { name: 'Piano', sound: 'housePiano', range: [57, 79] },
      pluck: { name: 'Synth stab', sound: 'stab', range: [55, 74] },
      marimba: { name: 'Marimba', sound: 'marimba', range: [57, 79] },
      pad: { name: 'Strings', sound: 'strings' },
      bass: { name: 'Organ bass', sound: 'organBass' },
    },
    kit: 'club',
    drums: {
      kick: 'X...X...X...X...',
      clap: '....X.......X...',
      hat: 'o.ooo.ooo.ooo.oo',
      open: '..x...x...x...x.',
    },
    fill: { kick: 'X...X...X.......', clap: '....X.......X.xX' },
    parts: [
      { name: 'Bass', sound: 'organBass', plays: 'bass', line: '..r-..r-..r-..rR', loudness: 0.8 },
      {
        name: 'Piano',
        sound: 'housePiano',
        plays: 'chords',
        line: 'x..x..x...x..x..',
        loudness: 0.4,
      },
    ],
    space: { walls: 'room', echo: 0.45, volume: 1.15, pump: 0.55 },
  },

  dnb: {
    name: 'Drum & bass',
    beatsPerMinute: 174,
    chords: [
      [5, 8, 0, 3],
      [1, 5, 8, 0],
      [8, 0, 3, 7],
      [3, 7, 10, 5],
    ],
    chordBars: 2,
    timing: { grid: 2, shift: 0, swing: 0 },
    lights: {
      bell: { name: 'Glass bell', sound: 'glassBell', range: [65, 84] },
      pluck: { name: 'Rave stab', sound: 'stab', range: [55, 72] },
      marimba: { name: 'Pluck', sound: 'synthPluck', range: [60, 79] },
      pad: { name: 'Dark pad', sound: 'pad' },
      bass: { name: 'Reese bass', sound: 'reese' },
    },
    kit: 'break',
    drums: {
      kick: 'X.........X..... X.....x...X.....',
      snare: '....X..o.o..X... ....X..o.o..X..o',
      hat: 'x.x.x.x.x.x.x.x.',
    },
    fill: { snare: '....X..o.oX.XxXX', open: '........x.......' },
    parts: [
      {
        name: 'Bass',
        sound: 'reese',
        plays: 'bass',
        line: 'r---------r----- ......r---..5---',
        loudness: 0.75,
      },
      {
        name: 'Pad',
        sound: 'tapeStrings',
        plays: 'chords',
        line: 'x---------------',
        loudness: 0.45,
      },
    ],
    space: { walls: 'hall', echo: 0.4, volume: 0.98 },
  },

  synthwave: {
    name: 'Synthwave',
    beatsPerMinute: 100,
    chords: [
      [9, 0, 4, 11],
      [5, 9, 0, 7],
      [0, 4, 7, 2],
      [7, 11, 2, 9],
    ],
    chordBars: 2,
    timing: { grid: 1, shift: 0, swing: 0 },
    lights: {
      bell: { name: 'Glass bell', sound: 'glassBell', range: [64, 86] },
      pluck: { name: 'Synth pluck', sound: 'synthPluck', range: [57, 79] },
      marimba: { name: 'Poly synth', sound: 'polySynth', range: [57, 76] },
      pad: { name: 'Strings', sound: 'strings' },
      bass: { name: 'Analog bass', sound: 'analogBass' },
    },
    kit: 'gated',
    drums: {
      kick: 'X.......X.......',
      snare: '....X.......X...',
      hat: 'x.o.x.o.x.o.x.o.',
    },
    fill: { snare: '....X.......X...', tom: '........xxx.x.X.' },
    parts: [
      {
        name: 'Bass',
        sound: 'analogBass',
        plays: 'bass',
        line: 'r.rrr.rrr.rrr.rR',
        loudness: 0.72,
      },
      {
        name: 'Strings',
        sound: 'strings',
        plays: 'chords',
        line: 'x-------------..',
        loudness: 0.4,
      },
    ],
    space: {
      walls: 'hall',
      echo: 0.45,
      volume: 1.25,
      pump: 0.35,
      delay: { beats: 0.75, feedback: 0.3, level: 0.22 },
    },
  },

  dub: {
    name: 'Dub',
    beatsPerMinute: 72,
    chords: [
      [9, 0, 4, 7],
      [9, 0, 4, 7],
      [2, 5, 9, 0],
      [4, 7, 11, 2],
    ],
    chordBars: 1,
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
    drums: {
      kick: '........X.......',
      rim: '........X.......',
      hat: 'x.o.x.o.x.o.x.oo',
    },
    fill: { snare: '..........x.xxX.', kick: '........X.....X.' },
    parts: [
      {
        name: 'Bass',
        sound: 'sub',
        plays: 'bass',
        line: 'r--.r-5-..7-r--. r--.r-r-..5-7--.',
        loudness: 0.95,
      },
      { name: 'Guitar', sound: 'skank', plays: 'chords', line: '..x...x...x...x.', loudness: 0.5 },
    ],
    space: {
      walls: 'room',
      echo: 0.4,
      volume: 0.95,
      delay: { beats: 0.75, feedback: 0.55, level: 0.5 },
    },
  },

  metal: {
    name: 'Metal',
    beatsPerMinute: 160,
    chords: [
      [4, 7, 11],
      [7, 10, 2],
      [5, 8, 0],
      [4, 7, 11],
    ],
    chordBars: 2,
    timing: { grid: 1, shift: 0, swing: 0 },
    lights: {
      bell: { name: 'Lead guitar', sound: 'leadGuitar', range: [64, 83] },
      pluck: { name: 'Palm mutes', sound: 'chug', range: [40, 55] },
      marimba: { name: 'Tapping', sound: 'tapping', range: [71, 88] },
      pad: { name: 'Power chords', sound: 'powerChord' },
      bass: { name: 'Dirty bass', sound: 'dirtyBass' },
    },
    kit: 'heavy',
    drums: {
      kick: 'X.xxX.xxX.xxX.xx XxxxXxxxXxxxXxxx',
      snare: '....X.......X...',
      hat: 'X...X...X...X...',
    },
    fill: { kick: 'X.xxX.xx........', snare: '....X...XxxxXxxX', tom: '..........xx..x.' },
    parts: [
      {
        name: 'Rhythm guitar',
        sound: 'chug',
        plays: 'bass',
        line: 'r.rrr.rrr.rrR.5. r.rrr.rr7.7.5.R.',
        loudness: 0.62,
        isDouble: true,
      },
      {
        name: 'Bass',
        sound: 'dirtyBass',
        plays: 'bass',
        line: 'r.rrr.rrr.rrr.5. r.rrr.rr7.7.5.r.',
        loudness: 0.6,
      },
    ],
    space: { walls: 'room', echo: 0.28, volume: 0.92 },
  },

  chiptune: {
    name: 'Chiptune',
    beatsPerMinute: 150,
    chords: [
      [0, 4, 7, 9],
      [7, 11, 2, 4],
      [9, 0, 4, 7],
      [5, 9, 0, 2],
    ],
    chordBars: 1,
    timing: { grid: 1, shift: 0, swing: 0 },
    lights: {
      bell: { name: 'Square', sound: 'square', range: [67, 88] },
      pluck: { name: 'Thin pulse', sound: 'thinPulse', range: [64, 84] },
      marimba: { name: 'Triangle', sound: 'triangle', range: [67, 88] },
      pad: { name: 'Soft pulse', sound: 'softPulse' },
      bass: { name: 'Chip bass', sound: 'chipBass' },
    },
    kit: 'chip',
    drums: {
      kick: 'X...x...X...x...',
      snare: '....X.......X...',
      hat: '..x...x...x...x.',
    },
    fill: { snare: '....X.......XxXx' },
    parts: [
      { name: 'Bass', sound: 'chipBass', plays: 'bass', line: 'r.r.R.r.r.r.R.5.', loudness: 0.75 },
      {
        name: 'Arpeggio',
        sound: 'thinPulse',
        plays: 'arpeggio',
        line: 'xxxxxxxxxxxxxxxx',
        loudness: 0.32,
      },
    ],
    space: { walls: 'room', echo: 0.12, volume: 1.3 },
  },

  ambient: AMBIENT,

  // The first version had moods instead of genres. Songs from then keep their chords, but nobody can choose these.
  dark: {
    ...AMBIENT,
    chords: [
      [9, 0, 4, 7],
      [5, 9, 0, 4],
      [0, 4, 7, 2],
      [4, 7, 11, 2],
    ],
  },
  dreamy: {
    ...AMBIENT,
    chords: [
      [5, 9, 0, 4],
      [7, 11, 2, 9],
      [4, 7, 11, 2],
      [9, 0, 4, 11],
    ],
  },
} satisfies Record<string, Genre>

export type GenreId = keyof typeof GENRES

export const genreOf = (id: GenreId): Genre => GENRES[id]
export const hasBand = (genre: Genre) => genre.parts.length > 0
export const isGenre = (text: string): text is GenreId => Object.hasOwn(GENRES, text)

/** The ones to choose from. */
export const GENRE_IDS: GenreId[] = (Object.keys(GENRES) as GenreId[]).filter(
  (id) => id !== 'dark' && id !== 'dreamy',
)
