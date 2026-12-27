/**
 * Counts light seconds, the seconds in which the patterns of the lights are written. They go by faster than real
 * ones: at 90 beats a minute, three times as fast.
 */
export class LightClock {
  private anchor = { light: 0, real: 0 }

  constructor(
    /** The time in real seconds, from the page or from the audio. */
    private source: () => number,
    private speed = 1,
  ) {
    this.anchor.real = source()
  }

  now(): number {
    return this.anchor.light + (this.source() - this.anchor.real) * this.speed
  }

  /** When a light second comes, in the real seconds of the source. */
  realTimeOf(light: number): number {
    return this.anchor.real + (light - this.anchor.light) / this.speed
  }

  setSpeed(speed: number) {
    this.anchor = { light: this.now(), real: this.source() }
    this.speed = speed
  }

  /** Counts on from `light` with another source, `delay` real seconds from now. */
  restart(source: () => number, light: number, delay = 0) {
    this.source = source
    this.anchor = { light, real: source() + delay }
  }
}

/** At 30 beats a minute, a light second is a real one, since a beat is two light seconds. */
export const speedOf = (beatsPerMinute: number) => beatsPerMinute / 30

export const pageSeconds = () => performance.now() / 1000
