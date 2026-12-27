import { bass, chords, light, riff, type Genre, type Track } from './genre.ts'

/** Nobody plays along with the lights. */
const ONLY_LIGHTS: Omit<Track, 'chords'> = {
  name: 'Only the lights',
  about: 'No backing track at all, just the lights.',
  beatsPerMinute: 90,
  chordBars: 2,
  parts: [],
  levels: { band: 1, all: 1 },
}

export const AMBIENT: Genre = {
  name: 'Ambient',
  look: {
    sea: '#0b1b2c',
    shallows: [
      [26, '#0e2235'],
      [12, '#12293f'],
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
  },
  lights: {
    bell: light('Bell', 'bell'),
    pluck: light('Pluck', 'pluck'),
    marimba: light('Marimba', 'marimba'),
    pad: light('Pad', 'pad'),
    bass: light('Bass', 'bass'),
    lead: light('Flute', 'flute', 65, 84),
    strum: light('Harp', 'harp', 55, 79),
    chime: light('Glass bell', 'glassBell', 67, 86),
    choir: light('Voices', 'voices'),
    keys: light('Electric piano', 'electricPiano', 55, 76),
  },
  kit: 'soft',
  space: { walls: 'hall', echo: 0.55 },
  grid: 0.5,
  balance: { drums: 1.4, tunes: 1.15 },
  tracks: {
    lights: { ...ONLY_LIGHTS, chords: 'Dadd9 Bm7 Gmaj7 Aadd9' },
    drone: {
      name: 'Deep drone',
      about: 'One long, low chord that slowly turns into the next.',
      beatsPerMinute: 70,
      chords: 'Dadd9 Aadd9 Gmaj7 Dadd9',
      chordBars: 4,
      parts: [
        bass('Drone', 'bass', 0.5, 'r-------5-------'),
        chords('Pad', 'pad', 0.4, 'x------------------------------.'),
      ],
      levels: { band: 1.65, all: 1.09 },
    },
    keys: {
      name: 'Quiet keys',
      about: 'A few chords on an electric piano, with a lot of silence between them.',
      beatsPerMinute: 76,
      chords: 'Gmaj7 Dadd9 Em7 Aadd9',
      chordBars: 2,
      parts: [
        chords('Keys', 'electricPiano', 0.5, 'x............... ......x.........'),
        bass('Bass', 'bass', 0.5, 'r--------------- ................'),
      ],
      levels: { band: 1.41, all: 1.04 },
    },
    tide: {
      name: 'Tide',
      about: 'Strings swell and sink, with the hiss of waves on a beach.',
      beatsPerMinute: 64,
      chords: 'Am7 Fmaj7 Cadd9 Gadd9',
      chordBars: 2,
      drums: { crash: '................ x...............', shaker: '........ooxxoo..' },
      parts: [
        chords('Strings', 'tapeStrings', 0.5, 'x-----------.... x-----------....'),
        bass('Bass', 'bass', 0.45, 'r-----------....'),
      ],
      levels: { band: 1.19, all: 1.06 },
    },
    harp: {
      name: 'Slow harp',
      about: 'A string is plucked, then the next, up and down again.',
      beatsPerMinute: 72,
      chords: 'Fmaj7 Cadd9 Dm7 Am7',
      chordBars: 1,
      parts: [
        riff('Harp', 'nylonGuitar', 0.5, 'r.3.5.7.R.7.5.3.'),
        chords('Pad', 'pad', 0.25, 'x--------------.'),
      ],
      levels: { band: 1.86, all: 1.04 },
    },
    heartbeat: {
      name: 'Heartbeat',
      about: 'A soft double knock and a deep hum below the lights.',
      beatsPerMinute: 60,
      chords: 'Em7 Cmaj7 Gadd9 Dadd9',
      chordBars: 2,
      beat: 'heartbeat',
      parts: [
        bass('Hum', 'sub', 0.55, 'r--------------.'),
        riff('Vibraphone', 'vibes', 0.35, '....5........... ....3.......7...'),
      ],
      levels: { band: 0.8, all: 1.15 },
    },
    choir: {
      name: 'Far-off choir',
      about: 'Voices from the other side of the water.',
      beatsPerMinute: 60,
      chords: 'Fadd9 Gadd9 Am7 Em7',
      chordBars: 2,
      parts: [
        bass('Bass', 'bass', 0.4, 'r---------------'),
        chords('Voices', 'voices', 0.35, 'x-----------.... ................'),
      ],
      levels: { band: 1.4, all: 1.18 },
    },
    nightforest: {
      name: 'Night forest',
      about: 'Drops of wood and water, and something that rustles.',
      beatsPerMinute: 78,
      chords: 'Gadd9 Em7 Cmaj7 Dadd9',
      chordBars: 2,
      drums: { shaker: '...o......o..... .....o.......oo.' },
      parts: [
        riff('Kalimba', 'kalimba', 0.5, 'r.....5...3..... ....7.....5...R.'),
        chords('Pad', 'pad', 0.25, 'x--------------.'),
      ],
      levels: { band: 2.16, all: 0.89 },
    },
    glacier: {
      name: 'Glacier',
      about: 'Clear, cold bells over ice that moves too slowly to see.',
      beatsPerMinute: 56,
      chords: 'Emadd9 Cmaj7 Gmaj7 Bm7',
      chordBars: 2,
      parts: [
        bass('Ice', 'sub', 0.5, 'r--------------.'),
        riff('Glass', 'glassBell', 0.35, 'r.......5....... ....3.......7...', { octave: 1 }),
        chords('Strings', 'tapeStrings', 0.3, 'x--------------.'),
      ],
      levels: { band: 0.65, all: 1.11 },
    },
    harbour: {
      name: 'Harbour',
      about: 'An accordion somewhere on the quay, and water against the boats.',
      beatsPerMinute: 66,
      chords: 'Dm7 Bbmaj7 Fadd9 C6',
      chordBars: 2,
      drums: { crash: '........o.......', rim: '..........o..... ................' },
      parts: [
        chords('Accordion', 'accordion', 0.35, 'x-----------.... x-------....x---'),
        bass('Bass', 'bass', 0.45, 'r-------5-------'),
      ],
      levels: { band: 1.15, all: 1.08 },
    },
    aurora: {
      name: 'Northern lights',
      about: 'Voices that slowly change colour, with a harp far above them.',
      beatsPerMinute: 58,
      chords: 'Gmaj7 Dadd9 Em7 Cmaj7',
      chordBars: 2,
      parts: [
        chords('Voices', 'voices', 0.35, 'x-----------------------------..'),
        riff('Harp', 'harp', 0.35, '....r...5....... ..3.....7.......', { octave: 1 }),
        bass('Bass', 'sub', 0.45, 'r--------------.'),
      ],
      levels: { band: 0.62, all: 1.16 },
    },
  },
}

/** The moods of the first version, which only have other chords. */
const mood = (chords: string): Genre => ({
  ...AMBIENT,
  tracks: { lights: { ...ONLY_LIGHTS, chords } },
})
export const DARK = mood('Am7 Fmaj7 Cadd9 Em7')
export const DREAMY = mood('Fmaj7 Gadd9 Em7 Amadd9')
