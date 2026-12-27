import type { Note } from './composer.ts'
import { isDrum, KITS, type Drum, type Kit } from './drums.ts'
import type { Hit } from './hit.ts'
import type { Room } from './room.ts'
import { SOUNDS, type Sound } from './sounds.ts'

/** How much of each sound goes to the echo. Low and short sounds get less, or everything turns to mud. */
const ECHO: Partial<Record<Sound | Drum, number>> = {
  bass: 0.15,
  sub: 0.05,
  uprightBass: 0.12,
  slapBass: 0.12,
  analogBass: 0.1,
  organBass: 0.08,
  reese: 0.1,
  dirtyBass: 0.05,
  chipBass: 0.05,
  chug: 0.15,
  powerChord: 0.35,
  crunchGuitar: 0.3,
  wobbleBass: 0.05,
  growlBass: 0.05,
  acidBass: 0.12,
  boom: 0.03,
  slidingBoom: 0.03,
  choppedKeys: 0.25,
  vocalChop: 0.5,
  kick: 0.05,
  tom: 0.3,
  hat: 0.12,
  open: 0.15,
  crash: 0.3,
  shaker: 0.2,
  snare: 0.3,
  clap: 0.35,
  rim: 0.6,
}
const USUAL_ECHO = 0.8
const DOUBLE_PAN = 0.75

type Played = Pick<Note, 'light' | 'sound' | 'pitch' | 'loudness' | 'pan' | 'isDouble'>

/** Plays one note at `when`, held for `length`. Both are real seconds, on the clock of the audio. */
export function strike(room: Room, kit: Kit, note: Played, length: number, when: number) {
  if (note.isDouble) {
    for (const pan of [-DOUBLE_PAN, DOUBLE_PAN]) {
      strike(room, kit, { ...note, pan, isDouble: false }, length, when)
    }
    return
  }

  const { audio } = room
  const { sound, loudness } = note
  const volume = audio.createGain()
  const gate = audio.createGain()
  const position = audio.createStereoPanner()
  const echo = audio.createGain()
  position.pan.value = note.pan
  echo.gain.value = ECHO[sound] ?? USUAL_ECHO
  volume.connect(gate).connect(position)
  position.connect(isDrum(sound) ? room.drums : room.music)
  position.connect(echo).connect(room.echo)

  const frequency = 440 * 2 ** ((note.pitch - 69) / 12)
  const hit: Hit = { room, volume, frequency, loudness, length, when, sources: [], end: when }
  if (isDrum(sound)) KITS[kit][sound](hit)
  else SOUNDS[sound](hit)
  if (sound === 'kick') room.pump(when)
  if (note.light) room.crowd.add({ start: when, end: hit.end, gate, sources: hit.sources })
}
