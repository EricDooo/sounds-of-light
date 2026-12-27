import type { Note } from './composer.ts'
import { genreOf, type GenreId } from './genres.ts'
import { LightClock, pageSeconds, speedOf } from './light-clock.ts'
import { buildRoom, fadeIn, fadeOut, type Room } from './room.ts'
import { strike } from './strike.ts'

const CHECK_EVERY = 30 // milliseconds
/** How far ahead notes are handed to the audio, in real seconds. Pages in the background are only woken once a second. */
const AHEAD = 0.14
const AHEAD_IN_BACKGROUND = 1.3
const REST_AFTER = 1500 // milliseconds

/** Plays the notes it is given, a moment ahead of time, so that a busy page can't make them late. */
export class Player {
  readonly clock: LightClock
  private fog = 0
  private room: Room | null = null
  private timer: ReturnType<typeof setInterval> | null = null
  /** Whether it should play. Starting the audio takes a moment, and someone may press Stop before it is ready. */
  private isWanted = false
  /** Up to where notes have been handed to the audio, in light seconds. */
  private handedOver = 0

  constructor(
    private notesBetween: (from: number, to: number) => Note[],
    private genre: GenreId,
    private beatsPerMinute: number,
  ) {
    this.clock = new LightClock(pageSeconds, speedOf(beatsPerMinute))
  }

  /** Starts the song from the beginning. Has to be called from a click, or browsers keep the page silent. */
  async play() {
    this.isWanted = true
    this.room ??= buildRoom(new AudioContext())
    const audio = this.room.audio as AudioContext
    await audio.resume()
    if (!this.isWanted) return
    this.room.setSpace(genreOf(this.genre).space, this.beatsPerMinute)
    this.room.setFog(this.fog)
    fadeIn(this.room)

    this.clock.restart(() => audio.currentTime, 0, 0.1)
    this.handedOver = -1e-3 // so that a note at the very start is played
    this.timer ??= setInterval(() => this.handOver(), CHECK_EVERY)
  }

  stop() {
    this.isWanted = false
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    this.clock.restart(pageSeconds, this.clock.now())
    if (this.room) fadeOut(this.room)
    setTimeout(() => this.rest(), REST_AFTER)
  }

  /** Switches the audio off once it is silent, to save the battery. */
  private rest() {
    if (!this.isWanted) void (this.room?.audio as AudioContext | undefined)?.suspend()
  }

  /** The genre decides how the notes sound. Which notes there are is up to whoever hands them over. */
  setStyle(genre: GenreId, beatsPerMinute: number) {
    this.genre = genre
    this.beatsPerMinute = beatsPerMinute
    this.clock.setSpeed(speedOf(beatsPerMinute))
    this.room?.setSpace(genreOf(genre).space, beatsPerMinute)
  }

  setFog(fog: number) {
    this.fog = fog
    this.room?.setFog(fog)
  }

  private handOver() {
    if (!this.room) return
    const ahead = document.hidden ? AHEAD_IN_BACKGROUND : AHEAD
    const speed = speedOf(this.beatsPerMinute)
    const until = this.clock.now() + ahead * speed
    if (until <= this.handedOver) return

    const { kit } = genreOf(this.genre)
    for (const note of this.notesBetween(this.handedOver, until)) {
      const when = Math.max(this.room.audio.currentTime, this.clock.realTimeOf(note.time))
      strike(this.room, kit, note, note.length / speed, when)
    }
    this.handedOver = until
  }
}
