import type { Track, Tracks } from '../track.ts'

/** Nobody plays along with the lights. */
const ALONE: Omit<Track, 'chords'> = {
  name: 'Only the lights',
  about: 'No band at all, just the lights.',
  beatsPerMinute: 90,
  chordBars: 2,
  drums: {},
  parts: [],
  loudness: 1,
  volume: 1,
}

export const AMBIENT = {
  lights: { ...ALONE, chords: 'Dadd9 Bm7 Gmaj7 Aadd9' },
  drone: {
    name: 'Deep drone',
    about: 'One long, low chord that slowly turns into the next.',
    beatsPerMinute: 70,
    chords: 'Dadd9 Aadd9 Gmaj7 Dadd9',
    chordBars: 4,
    drums: {},
    parts: [
      { name: 'Drone', sound: 'bass', plays: 'bass', line: 'r-------5-------', loudness: 0.5 },
      {
        name: 'Pad',
        sound: 'pad',
        plays: 'chords',
        line: 'x------------------------------.',
        loudness: 0.4,
      },
    ],
    loudness: 1.65,
    volume: 1.09,
  },
  keys: {
    name: 'Quiet keys',
    about: 'A few chords on an electric piano, with a lot of silence between them.',
    beatsPerMinute: 76,
    chords: 'Gmaj7 Dadd9 Em7 Aadd9',
    chordBars: 2,
    drums: {},
    parts: [
      {
        name: 'Keys',
        sound: 'electricPiano',
        plays: 'chords',
        line: 'x............... ......x.........',
        loudness: 0.5,
      },
      {
        name: 'Bass',
        sound: 'bass',
        plays: 'bass',
        line: 'r--------------- ................',
        loudness: 0.5,
      },
    ],
    loudness: 1.41,
    volume: 1.04,
  },
  tide: {
    name: 'Tide',
    about: 'Strings swell and sink, with the hiss of waves on a beach.',
    beatsPerMinute: 64,
    chords: 'Am7 Fmaj7 Cadd9 Gadd9',
    chordBars: 2,
    drums: { crash: '................ x...............', shaker: '........ooxxoo..' },
    parts: [
      {
        name: 'Strings',
        sound: 'tapeStrings',
        plays: 'chords',
        line: 'x-----------.... x-----------....',
        loudness: 0.5,
      },
      { name: 'Bass', sound: 'bass', plays: 'bass', line: 'r-----------....', loudness: 0.45 },
    ],
    loudness: 1.19,
    volume: 1.06,
  },
  harp: {
    name: 'Slow harp',
    about: 'A string is plucked, then the next, up and down again.',
    beatsPerMinute: 72,
    chords: 'Fmaj7 Cadd9 Dm7 Am7',
    chordBars: 1,
    drums: {},
    parts: [
      {
        name: 'Harp',
        sound: 'nylonGuitar',
        plays: 'riff',
        line: 'r.3.5.7.R.7.5.3.',
        loudness: 0.5,
      },
      { name: 'Pad', sound: 'pad', plays: 'chords', line: 'x--------------.', loudness: 0.25 },
    ],
    loudness: 1.86,
    volume: 1.04,
  },
  heartbeat: {
    name: 'Heartbeat',
    about: 'A soft double knock and a deep hum below the lights.',
    beatsPerMinute: 60,
    chords: 'Em7 Cmaj7 Gadd9 Dadd9',
    chordBars: 2,
    drums: { kick: 'x.o.....x.o.....' },
    parts: [
      { name: 'Hum', sound: 'sub', plays: 'bass', line: 'r--------------.', loudness: 0.55 },
      {
        name: 'Vibraphone',
        sound: 'vibes',
        plays: 'riff',
        line: '....5........... ....3.......7...',
        loudness: 0.35,
      },
    ],
    loudness: 0.8,
    volume: 1.15,
  },
} satisfies Tracks

/** The chords of the moods in the first version. */
export const DARK = { lights: { ...ALONE, chords: 'Am7 Fmaj7 Cadd9 Em7' } } satisfies Tracks
export const DREAMY = { lights: { ...ALONE, chords: 'Fmaj7 Gadd9 Em7 Amadd9' } } satisfies Tracks
