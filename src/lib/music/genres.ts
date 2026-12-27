import type { Places, Timing } from '../lights/pattern.ts'
import type { Drum, Kit } from './drums.ts'
import { chordsNamed, type Chord } from './harmony.ts'
import type { Space } from './room.ts'
import type { Sound } from './sounds.ts'
import type { Part, Track, Tracks } from './track.ts'
import { AMBIENT, DARK, DREAMY } from './tracks/ambient.ts'
import { CHIPTUNE } from './tracks/chiptune.ts'
import { CLASSICAL } from './tracks/classical.ts'
import { COUNTRY } from './tracks/country.ts'
import { DNB } from './tracks/dnb.ts'
import { DUB } from './tracks/dub.ts'
import { DUBSTEP } from './tracks/dubstep.ts'
import { FUNK } from './tracks/funk.ts'
import { HIPHOP } from './tracks/hiphop.ts'
import { HOUSE } from './tracks/house.ts'
import { JAZZ } from './tracks/jazz.ts'
import { LATIN } from './tracks/latin.ts'
import { LOFI } from './tracks/lofi.ts'
import { METAL } from './tracks/metal.ts'
import { RNB } from './tracks/rnb.ts'
import { ROCK } from './tracks/rock.ts'
import { SHANTY } from './tracks/shanty.ts'
import { SYNTHWAVE } from './tracks/synthwave.ts'

/**
 * What a light can play. Every genre has its own sound for each of these, so a link works in all of them. Links hold
 * these words, so they have to stay the same.
 */
export const TUNES = [
  'bell',
  'pluck',
  'marimba',
  'pad',
  'bass',
  'lead',
  'strum',
  'chime',
  'choir',
  'keys',
] as const
export type Tune = (typeof TUNES)[number]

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
  /** Where lights that play a drum or the bass can be, if the genre loops. */
  places: Partial<Record<Drum | 'bass', Places>>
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
    lead: { name: 'Flute', sound: 'flute', range: [65, 84] },
    strum: { name: 'Harp', sound: 'harp', range: [55, 79] },
    chime: { name: 'Glass bell', sound: 'glassBell', range: [67, 86] },
    choir: { name: 'Voices', sound: 'voices' },
    keys: { name: 'Electric piano', sound: 'electricPiano', range: [55, 76] },
  },
  kit: 'soft',
  space: { walls: 'hall', echo: 0.55 },
  tracks: AMBIENT,
}

export const GENRES = {
  hiphop: {
    name: 'Hip hop',
    timing: { grid: 1, shift: 0, swing: 0.3, loops: true },
    lights: {
      bell: { name: 'Electric piano', sound: 'electricPiano', range: [57, 76] },
      pluck: { name: 'Jazz guitar', sound: 'cleanGuitar', range: [52, 74] },
      marimba: { name: 'Vibraphone', sound: 'vibes', range: [60, 81] },
      pad: { name: 'Soul strings', sound: 'tapeStrings' },
      bass: { name: '808 bass', sound: 'boom' },
      lead: { name: 'Whistle synth', sound: 'whistle', range: [72, 91] },
      strum: { name: 'Brass hit', sound: 'brassHit', range: [53, 74] },
      chime: { name: 'Cold bell', sound: 'glassBell', range: [72, 91] },
      choir: { name: 'Vocal chop', sound: 'vocalChop' },
      keys: { name: 'Chopped keys', sound: 'choppedKeys', range: [55, 76] },
    },
    kit: 'sampler',
    space: { walls: 'room', echo: 0.24, crackle: 0.5, tone: 12_000 },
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
      lead: { name: 'Flute', sound: 'flute', range: [65, 84] },
      strum: { name: 'Clean guitar', sound: 'cleanGuitar', range: [52, 74] },
      chime: { name: 'Glass bell', sound: 'glassBell', range: [69, 88] },
      choir: { name: 'Soft pad', sound: 'pad' },
      keys: { name: 'Piano', sound: 'piano', range: [55, 76] },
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
      lead: { name: 'Trumpet', sound: 'trumpet', range: [62, 79] },
      strum: { name: 'Scratch guitar', sound: 'skank', range: [57, 74] },
      chime: { name: 'Vibraphone', sound: 'vibes', range: [62, 83] },
      choir: { name: 'Strings', sound: 'strings' },
      keys: { name: 'Electric piano', sound: 'electricPiano', range: [57, 76] },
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
      lead: { name: 'Big synth', sound: 'superSaw', range: [60, 79] },
      strum: { name: 'Clean guitar', sound: 'cleanGuitar', range: [57, 78] },
      chime: { name: 'Glass bell', sound: 'glassBell', range: [67, 86] },
      choir: { name: 'Voices', sound: 'voices' },
      keys: { name: 'Organ', sound: 'organ', range: [57, 76] },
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
      lead: { name: 'Big synth', sound: 'superSaw', range: [60, 79] },
      strum: { name: 'Clean guitar', sound: 'cleanGuitar', range: [57, 78] },
      chime: { name: 'Kalimba', sound: 'kalimba', range: [64, 83] },
      choir: { name: 'Voices', sound: 'voices' },
      keys: { name: 'Piano', sound: 'piano', range: [57, 78] },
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
      lead: { name: 'Lead guitar', sound: 'leadGuitar', range: [62, 81] },
      strum: { name: 'Clean guitar', sound: 'cleanGuitar', range: [57, 78] },
      chime: { name: 'Music box', sound: 'musicBox', range: [69, 88] },
      choir: { name: 'Soft pad', sound: 'pad' },
      keys: { name: 'Electric piano', sound: 'electricPiano', range: [57, 76] },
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
      lead: { name: 'Trumpet', sound: 'trumpet', range: [60, 77] },
      strum: { name: 'Clean guitar', sound: 'cleanGuitar', range: [55, 76] },
      chime: { name: 'Steel drum', sound: 'steelDrum', range: [64, 83] },
      choir: { name: 'Voices', sound: 'voices' },
      keys: { name: 'Piano', sound: 'piano', range: [57, 76] },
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
      lead: { name: 'Open guitar', sound: 'crunchGuitar', range: [52, 69] },
      strum: { name: 'Clean guitar', sound: 'cleanGuitar', range: [55, 76] },
      chime: { name: 'Church bell', sound: 'tubularBell', range: [60, 79] },
      choir: { name: 'Dark choir', sound: 'voices' },
      keys: { name: 'Church organ', sound: 'organ', range: [55, 74] },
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
      lead: { name: 'Lead pulse', sound: 'chipLead', range: [67, 86] },
      strum: { name: 'Warble', sound: 'warble', range: [60, 79] },
      chime: { name: 'Coin', sound: 'coin', range: [72, 91] },
      choir: { name: 'Siren', sound: 'theremin' },
      keys: { name: 'Old synth', sound: 'synthPluck', range: [62, 81] },
    },
    kit: 'chip',
    space: { walls: 'room', echo: 0.12 },
    tracks: CHIPTUNE,
  },

  jazz: {
    name: 'Jazz',
    timing: { grid: 1, shift: 0, swing: 0.33 },
    lights: {
      bell: { name: 'Vibraphone', sound: 'vibes', range: [60, 81] },
      pluck: { name: 'Jazz guitar', sound: 'cleanGuitar', range: [52, 74] },
      marimba: { name: 'Piano', sound: 'piano', range: [60, 81] },
      pad: { name: 'Saxophone', sound: 'saxophone' },
      bass: { name: 'Double bass', sound: 'uprightBass' },
      lead: { name: 'Trumpet', sound: 'trumpet', range: [62, 79] },
      strum: { name: 'Rhythm guitar', sound: 'nylonGuitar', range: [52, 74] },
      chime: { name: 'Celesta', sound: 'musicBox', range: [72, 91] },
      choir: { name: 'Clarinet', sound: 'clarinet' },
      keys: { name: 'Organ', sound: 'organ', range: [55, 74] },
    },
    kit: 'brushes',
    space: { walls: 'room', echo: 0.45, tone: 13_000 },
    tracks: JAZZ,
  },

  rock: {
    name: 'Rock',
    timing: { grid: 1, shift: 0, swing: 0 },
    lights: {
      bell: { name: 'Lead guitar', sound: 'leadGuitar', range: [62, 81] },
      pluck: { name: 'Clean guitar', sound: 'cleanGuitar', range: [55, 76] },
      marimba: { name: 'Organ', sound: 'organ', range: [57, 76] },
      pad: { name: 'Loud guitar', sound: 'crunchGuitar' },
      bass: { name: 'Bass', sound: 'dirtyBass' },
      lead: { name: 'Harmonica', sound: 'harmonica', range: [62, 81] },
      strum: { name: 'Wah guitar', sound: 'wahGuitar', range: [57, 76] },
      chime: { name: 'Bells', sound: 'tubularBell', range: [62, 81] },
      choir: { name: 'Crowd', sound: 'voices' },
      keys: { name: 'Piano', sound: 'piano', range: [57, 78] },
    },
    kit: 'rock',
    space: { walls: 'room', echo: 0.35 },
    tracks: ROCK,
  },

  latin: {
    name: 'Latin',
    timing: { grid: 1, shift: 0, swing: 0 },
    lights: {
      bell: { name: 'Trumpet', sound: 'trumpet', range: [62, 79] },
      pluck: { name: 'Spanish guitar', sound: 'nylonGuitar', range: [52, 74] },
      marimba: { name: 'Marimba', sound: 'marimba', range: [60, 79] },
      pad: { name: 'Accordion', sound: 'accordion' },
      bass: { name: 'Double bass', sound: 'uprightBass' },
      lead: { name: 'Flute', sound: 'flute', range: [67, 86] },
      strum: { name: 'Electric guitar', sound: 'cleanGuitar', range: [57, 78] },
      chime: { name: 'Steel drum', sound: 'steelDrum', range: [64, 83] },
      choir: { name: 'Saxophone', sound: 'saxophone' },
      keys: { name: 'Piano', sound: 'piano', range: [60, 81] },
    },
    kit: 'latin',
    space: { walls: 'room', echo: 0.4 },
    tracks: LATIN,
  },

  dubstep: {
    name: 'Dubstep',
    timing: { grid: 1, shift: 0, swing: 0 },
    lights: {
      bell: { name: 'Glass bell', sound: 'glassBell', range: [65, 84] },
      pluck: { name: 'Synth stab', sound: 'stab', range: [55, 72] },
      marimba: { name: 'Synth pluck', sound: 'synthPluck', range: [60, 79] },
      pad: { name: 'Voices', sound: 'voices' },
      bass: { name: 'Wobble bass', sound: 'wobbleBass' },
      lead: { name: 'Big synth', sound: 'superSaw', range: [60, 79] },
      strum: { name: 'Beep', sound: 'square', range: [64, 83] },
      chime: { name: 'Kalimba', sound: 'kalimba', range: [64, 83] },
      choir: { name: 'Strings', sound: 'strings' },
      keys: { name: 'Piano', sound: 'piano', range: [57, 78] },
    },
    kit: 'giant',
    space: { walls: 'room', echo: 0.4, pump: 0.45 },
    tracks: DUBSTEP,
  },

  rnb: {
    name: 'R&B',
    timing: { grid: 1, shift: 0, swing: 0.12 },
    lights: {
      bell: { name: 'Soft bell', sound: 'vibes', range: [65, 84] },
      pluck: { name: 'Clean guitar', sound: 'cleanGuitar', range: [55, 76] },
      marimba: { name: 'Electric piano', sound: 'electricPiano', range: [57, 76] },
      pad: { name: 'Voices', sound: 'voices' },
      bass: { name: 'Deep bass', sound: 'sub' },
      lead: { name: 'Saxophone', sound: 'saxophone', range: [58, 77] },
      strum: { name: 'Harp', sound: 'harp', range: [57, 79] },
      chime: { name: 'Music box', sound: 'musicBox', range: [69, 88] },
      choir: { name: 'Strings', sound: 'strings' },
      keys: { name: 'Piano', sound: 'piano', range: [57, 78] },
    },
    kit: 'silk',
    space: { walls: 'hall', echo: 0.35 },
    tracks: RNB,
  },

  country: {
    name: 'Country',
    timing: { grid: 1, shift: 0, swing: 0 },
    lights: {
      bell: { name: 'Steel guitar', sound: 'steelGuitar', range: [60, 79] },
      pluck: { name: 'Banjo', sound: 'banjo', range: [55, 76] },
      marimba: { name: 'Piano', sound: 'piano', range: [60, 79] },
      pad: { name: 'Fiddle', sound: 'fiddle' },
      bass: { name: 'Double bass', sound: 'uprightBass' },
      lead: { name: 'Harmonica', sound: 'harmonica', range: [62, 81] },
      strum: { name: 'Acoustic guitar', sound: 'nylonGuitar', range: [52, 74] },
      chime: { name: 'Bright guitar', sound: 'cleanGuitar', range: [62, 83] },
      choir: { name: 'Squeezebox', sound: 'accordion' },
      keys: { name: 'Organ', sound: 'organ', range: [57, 76] },
    },
    kit: 'train',
    space: { walls: 'room', echo: 0.4 },
    tracks: COUNTRY,
  },

  classical: {
    name: 'Classical',
    timing: { grid: 1, shift: 0, swing: 0 },
    lights: {
      bell: { name: 'Celesta', sound: 'musicBox', range: [72, 91] },
      pluck: { name: 'Plucked strings', sound: 'pizzicato', range: [55, 76] },
      marimba: { name: 'Harpsichord', sound: 'harpsichord', range: [60, 81] },
      pad: { name: 'Violins', sound: 'strings' },
      bass: { name: 'Cello', sound: 'cello' },
      lead: { name: 'Flute', sound: 'flute', range: [67, 86] },
      strum: { name: 'Harp', sound: 'harp', range: [55, 79] },
      chime: { name: 'Xylophone', sound: 'xylophone', range: [72, 91] },
      choir: { name: 'Choir', sound: 'voices' },
      keys: { name: 'Piano', sound: 'piano', range: [55, 79] },
    },
    kit: 'orchestra',
    space: { walls: 'hall', echo: 0.65 },
    tracks: CLASSICAL,
  },

  shanty: {
    name: 'Sea shanty',
    timing: { grid: 1, shift: 0, swing: 0.33 },
    lights: {
      bell: { name: 'Tin whistle', sound: 'flute', range: [72, 91] },
      pluck: { name: 'Banjo', sound: 'banjo', range: [57, 77] },
      marimba: { name: 'Squeezebox', sound: 'accordion', range: [60, 79] },
      pad: { name: 'Voices', sound: 'voices' },
      bass: { name: 'Double bass', sound: 'uprightBass' },
      lead: { name: 'Fiddle', sound: 'fiddle', range: [62, 81] },
      strum: { name: 'Guitar', sound: 'nylonGuitar', range: [52, 74] },
      chime: { name: "Ship's bell", sound: 'tubularBell', range: [67, 86] },
      choir: { name: 'Harmonica', sound: 'harmonica' },
      keys: { name: 'Old piano', sound: 'piano', range: [57, 78] },
    },
    kit: 'deck',
    space: { walls: 'room', echo: 0.5 },
    tracks: SHANTY,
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
    places: timing.loops ? placesOf(track.drums) : {},
    chords: chordsNamed(chords),
    timing: { ...timing, swing },
    space: { ...space, volume, ...changes },
  }
}

/** The lights hit a drum where the beat of the track has it, and the bass goes along with the kick. */
function placesOf({ kick, snare, clap, rim, hat, shaker }: Track['drums']): Arrangement['places'] {
  const backbeat = snare ?? clap ?? rim
  const lines = { kick, bass: kick, snare: backbeat, clap: clap ?? backbeat, hat: hat ?? shaker }
  return Object.fromEntries(
    Object.entries(lines).flatMap(([name, line]) => {
      const signs = [...(line ?? '').replaceAll(' ', '')]
      const steps = signs.flatMap((sign, step) => (/[.o]/.test(sign) ? [] : [step]))
      return steps.length ? [[name, { steps, length: signs.length }]] : []
    }),
  )
}

export const hasBand = ({ parts }: Arrangement) => parts.length > 0
