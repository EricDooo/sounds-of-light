import type { Note } from './composer.ts'
import { isDrum, type Drum } from './drums.ts'
import type { Sound } from './sounds.ts'

const TICKS_PER_BEAT = 480
const TICKS_PER_LIGHT_SECOND = TICKS_PER_BEAT / 2
const DRUM_CHANNEL = 9

/** The closest sound in the standard list that every music program knows, counted from 0. */
const PROGRAMS: Record<Sound, number> = {
  bell: 9,
  pluck: 45,
  marimba: 12,
  pad: 89,
  bass: 33,
  vibes: 11,
  musicBox: 10,
  kalimba: 108,
  electricPiano: 4,
  glassBell: 98,
  cleanGuitar: 26,
  nylonGuitar: 24,
  uprightBass: 32,
  slapBass: 36,
  clavinet: 7,
  skank: 27,
  wahGuitar: 28,
  chug: 28,
  powerChord: 30,
  leadGuitar: 30,
  tapping: 29,
  dirtyBass: 34,
  horns: 61,
  strings: 50,
  tapeStrings: 48,
  polySynth: 90,
  stab: 55,
  synthPluck: 80,
  analogBass: 38,
  reese: 39,
  sub: 39,
  melodica: 22,
  organ: 16,
  organBass: 38,
  housePiano: 1,
  square: 80,
  thinPulse: 80,
  softPulse: 80,
  triangle: 79,
  chipBass: 38,
  crunchGuitar: 29,
  banjo: 105,
  harpsichord: 6,
  pizzicato: 45,
  saxophone: 66,
  trumpet: 56,
  fiddle: 110,
  cello: 42,
  flute: 73,
  accordion: 21,
  steelGuitar: 25,
  voices: 52,
  wobbleBass: 38,
  growlBass: 38,
  acidBass: 38,
  twang: 27,
  acousticGuitar: 25,
  mandolin: 105,
  zap: 80,
  boom: 38,
  slidingBoom: 38,
  choppedKeys: 4,
  vocalChop: 54,
  whistle: 78,
  brassHit: 61,
  cowbell: 113,
  piano: 0,
  steelDrum: 114,
  xylophone: 13,
  tubularBell: 14,
  harp: 46,
  sitar: 104,
  clarinet: 71,
  harmonica: 22,
  theremin: 78,
  superSaw: 81,
  chipLead: 80,
  coin: 80,
  warble: 80,
}

const DRUM_NOTES: Record<Drum, number> = {
  kick: 36,
  snare: 38,
  clap: 39,
  rim: 37,
  tom: 45,
  hat: 42,
  open: 46,
  crash: 49,
  shaker: 70,
}

/** Makes a MIDI file with one track for each light and for everyone in the band. */
export function midiFile(notes: Note[], beatsPerMinute: number, title: string): Uint8Array {
  const tracks = [tempoTrack(beatsPerMinute, title)]
  const channels = channelsFor(notes)
  for (const ofPlayer of groupByPlayer(notes)) tracks.push(playerTrack(ofPlayer, channels))
  const header = [...uint16(1), ...uint16(tracks.length), ...uint16(TICKS_PER_BEAT)]
  return new Uint8Array([
    ...chunk('MThd', header),
    ...tracks.flatMap((bytes) => chunk('MTrk', bytes)),
  ])
}

interface Event {
  tick: number
  /** The bytes after the time. */
  bytes: number[]
}

function tempoTrack(beatsPerMinute: number, title: string): number[] {
  const microsecondsPerBeat = Math.round(60_000_000 / beatsPerMinute)
  return track([
    { tick: 0, bytes: text(title) },
    { tick: 0, bytes: [0xff, 0x51, 3, ...uint32(microsecondsPerBeat).slice(1)] },
    { tick: 0, bytes: [0xff, 0x58, 4, 4, 2, 24, 8] }, // 4/4
  ])
}

/** Each sound has a channel of its own. There are fewer in a song than the fifteen that a file has room for. */
function channelsFor(notes: Note[]): Map<Note['sound'], number> {
  const channels = new Map<Note['sound'], number>()
  for (const { sound } of notes) {
    if (channels.has(sound) || isDrum(sound)) continue
    const channel = channels.size
    channels.set(sound, channel < DRUM_CHANNEL ? channel : channel + 1)
  }
  return channels
}

function playerTrack(notes: Note[], channels: Map<Note['sound'], number>): number[] {
  const { track: name, sound } = notes[0]!
  const channel = channels.get(sound) ?? DRUM_CHANNEL

  const events: Event[] = [{ tick: 0, bytes: text(name) }]
  if (!isDrum(sound)) events.push({ tick: 0, bytes: [0xc0 | channel, PROGRAMS[sound]] })
  for (const note of notes) {
    const start = Math.max(0, Math.round(note.time * TICKS_PER_LIGHT_SECOND))
    const end = start + Math.max(1, Math.round(note.length * TICKS_PER_LIGHT_SECOND))
    const pitch = isDrum(note.sound) ? DRUM_NOTES[note.sound] : note.pitch
    const velocity = Math.min(127, Math.max(1, Math.round(note.loudness * 110)))
    events.push({ tick: start, bytes: [0x90 | channel, pitch, velocity] })
    events.push({ tick: end, bytes: [0x80 | channel, pitch, 0] })
  }
  return track(events)
}

function groupByPlayer(notes: Note[]): Note[][] {
  const groups = new Map<string, Note[]>()
  for (const note of notes) {
    // A light that changes between a drum and a tune along the way gets a track for each.
    const player = `${note.light?.id ?? note.track} ${isDrum(note.sound)}`
    const group = groups.get(player)
    if (group) group.push(note)
    else groups.set(player, [note])
  }
  return [...groups.values()]
}

/** Puts the events in order. Each one starts with the time since the one before it. */
function track(events: Event[]): number[] {
  const isEnd = ({ bytes }: Event) => (bytes[0]! & 0xf0) === 0x80
  const inOrder = [...events].sort((a, b) => a.tick - b.tick || Number(isEnd(b)) - Number(isEnd(a)))
  const bytes: number[] = []
  let last = 0
  for (const event of inOrder) {
    bytes.push(...variableLength(event.tick - last), ...event.bytes)
    last = event.tick
  }
  return [...bytes, 0, 0xff, 0x2f, 0] // the end of the track
}

function text(words: string): number[] {
  const bytes = [...new TextEncoder().encode(words)]
  return [0xff, 0x03, ...variableLength(bytes.length), ...bytes]
}

const chunk = (name: string, bytes: number[]) => [
  ...new TextEncoder().encode(name),
  ...uint32(bytes.length),
  ...bytes,
]

/** Seven bits in each byte. All but the last byte have the eighth bit set. */
function variableLength(value: number): number[] {
  const bytes = [value & 0x7f]
  for (let rest = value >> 7; rest > 0; rest >>= 7) bytes.unshift((rest & 0x7f) | 0x80)
  return bytes
}

const uint16 = (value: number) => [(value >> 8) & 0xff, value & 0xff]
const uint32 = (value: number) => [...uint16(value >>> 16), ...uint16(value & 0xffff)]
