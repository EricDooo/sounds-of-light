import type { Note } from './composer.ts'
import type { Instrument } from './instruments.ts'

const TICKS_PER_BEAT = 480
const TICKS_PER_LIGHT_SECOND = TICKS_PER_BEAT / 2
const DRUM_CHANNEL = 9

/** The closest sound in the standard list that every music program knows, counted from 0. Each has its own channel. */
const PROGRAMS: Partial<Record<Instrument, { channel: number; program: number }>> = {
  bell: { channel: 0, program: 9 }, // glockenspiel
  pluck: { channel: 1, program: 45 }, // plucked strings
  marimba: { channel: 2, program: 12 },
  pad: { channel: 3, program: 89 }, // warm pad
  bass: { channel: 4, program: 33 }, // fingered bass
}

const DRUM_NOTES: Partial<Record<Instrument, number>> = { kick: 36, clap: 39, shaker: 70 }

/** Makes a MIDI file with one track for each light. */
export function midiFile(notes: Note[], beatsPerMinute: number, title: string): Uint8Array {
  const tracks = [tempoTrack(beatsPerMinute, title)]
  for (const ofLight of groupByLight(notes)) tracks.push(lightTrack(ofLight))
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

function lightTrack(notes: Note[]): number[] {
  const { light, instrument } = notes[0]!
  const program = PROGRAMS[instrument]
  const channel = program?.channel ?? DRUM_CHANNEL

  const events: Event[] = [{ tick: 0, bytes: text(light.name) }]
  if (program) events.push({ tick: 0, bytes: [0xc0 | channel, program.program] })
  for (const note of notes) {
    const start = Math.max(0, Math.round(note.time * TICKS_PER_LIGHT_SECOND))
    const end = start + Math.max(1, Math.round(note.length * TICKS_PER_LIGHT_SECOND))
    const pitch = program ? note.pitch : drumNote(note)
    const velocity = Math.min(127, Math.max(1, Math.round(note.loudness * 110)))
    events.push({ tick: start, bytes: [0x90 | channel, pitch, velocity] })
    events.push({ tick: end, bytes: [0x80 | channel, pitch, 0] })
  }
  return track(events)
}

const drumNote = ({ instrument, isStrong }: Note) =>
  DRUM_NOTES[instrument === 'kit' ? (isStrong ? 'kick' : 'shaker') : instrument] ?? 36

function groupByLight(notes: Note[]): Note[][] {
  const groups = new Map<string, Note[]>()
  for (const note of notes) {
    const group = groups.get(note.light.id)
    if (group) group.push(note)
    else groups.set(note.light.id, [note])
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
