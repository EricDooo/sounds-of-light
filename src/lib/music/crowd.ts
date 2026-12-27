/** A note of a light that can still be heard. The times are in seconds, on the clock of the audio. */
export interface Ringing {
  start: number
  end: number
  /** Lets the note through until it has to go. */
  gate: GainNode
  sources: AudioScheduledSourceNode[]
}

/** With a dozen lights there are about 30. A hundred lights could reach 300, which browsers can't keep up with. */
const MOST_RINGING = 64
const FADE = 0.03 // seconds, or it would click

/**
 * Keeps a hundred lights from asking too much of the browser. Every flash still gets its note, but when too many ring at
 * once, the one that is nearest to its end fades out early.
 */
export class Crowd {
  private ringing: Ringing[] = []

  add(note: Ringing) {
    this.ringing = this.ringing.filter((other) => other.end > note.start)
    if (this.ringing.length >= MOST_RINGING) this.makeRoomAt(note.start)
    this.ringing.push(note)
  }

  private makeRoomAt(when: number) {
    const begun = this.ringing.filter((note) => note.start < when)
    if (!begun.length) return
    const first = begun.reduce((a, b) => (b.end < a.end ? b : a))
    this.ringing.splice(this.ringing.indexOf(first), 1)
    first.gate.gain.setValueAtTime(1, when)
    first.gate.gain.linearRampToValueAtTime(0, when + FADE)
    if (first.end > when + FADE) for (const source of first.sources) source.stop(when + FADE)
  }
}
