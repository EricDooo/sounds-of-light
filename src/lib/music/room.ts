/** The space the instruments play in: an echo, the fog, and a limiter that keeps many notes at once from crackling. */
export interface Room {
  audio: BaseAudioContext
  dry: GainNode
  echo: GainNode
  /** A short recording of noise, for the drums. */
  hiss: AudioBuffer
  /** The volume of everything. */
  master: GainNode
  /** From 0, clear, to 1, thick fog: far away, dull and full of echo. */
  setFog(fog: number): void
}

const FULL_VOLUME = 1.3
const ECHO_SECONDS = 3
const LOUDEST_INPUT = 3

export function buildRoom(audio: BaseAudioContext): Room {
  const limiter = audio.createDynamicsCompressor()
  limiter.threshold.value = -14
  limiter.ratio.value = 8
  limiter.attack.value = 0.004
  const ceiling = audio.createWaveShaper()
  ceiling.curve = softCeiling()
  // The curve only covers levels up to 1, so the sound is made smaller to go through it.
  const shrink = audio.createGain()
  shrink.gain.value = 1 / LOUDEST_INPUT
  limiter.connect(shrink).connect(ceiling).connect(audio.destination)

  const muffle = audio.createBiquadFilter()
  muffle.type = 'lowpass'
  const master = audio.createGain()
  master.gain.value = FULL_VOLUME
  master.connect(muffle).connect(limiter)

  const dry = audio.createGain()
  dry.connect(master)
  const echo = audio.createGain()
  const walls = audio.createConvolver()
  walls.buffer = echoOf(audio)
  echo.connect(walls).connect(master)

  const setFog = (fog: number) => {
    const now = audio.currentTime
    dry.gain.setTargetAtTime(1 - 0.72 * fog, now, 0.1)
    echo.gain.setTargetAtTime(0.55 + 1.5 * fog, now, 0.1)
    muffle.frequency.setTargetAtTime(20_000 * 0.05 ** fog, now, 0.1)
  }
  dry.gain.value = 1
  echo.gain.value = 0.55
  muffle.frequency.value = 20_000

  return { audio, dry, echo, hiss: noise(audio, 0.25), master, setFog }
}

export function fadeIn(room: Room) {
  room.master.gain.cancelScheduledValues(0)
  room.master.gain.setTargetAtTime(FULL_VOLUME, room.audio.currentTime, 0.03)
}

export function fadeOut(room: Room) {
  room.master.gain.cancelScheduledValues(0)
  room.master.gain.setTargetAtTime(0, room.audio.currentTime, 0.08)
}

/**
 * The limiter reacts a moment late, so the start of many drums at once still gets through. This leaves normal levels
 * alone and rounds off the ones above, so that nothing goes over 1, where speakers crackle.
 */
function softCeiling(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(4097)
  const untouched = 0.7
  const room = 0.98 - untouched
  for (let i = 0; i < curve.length; i++) {
    const level = ((i / (curve.length - 1)) * 2 - 1) * LOUDEST_INPUT
    const above = Math.max(0, Math.abs(level) - untouched)
    curve[i] =
      Math.sign(level) * (Math.min(Math.abs(level), untouched) + room * Math.tanh(above / room))
  }
  return curve
}

/** What a clap in a large hall would leave behind: soft noise that dies out. */
function echoOf(audio: BaseAudioContext): AudioBuffer {
  const buffer = noise(audio, ECHO_SECONDS, 2)
  for (let channel = 0; channel < 2; channel++) {
    const samples = buffer.getChannelData(channel)
    let smooth = 0
    for (let i = 0; i < samples.length; i++) {
      smooth += 0.35 * (samples[i]! - smooth)
      samples[i] = smooth * (1 - i / samples.length) ** 3
    }
  }
  return buffer
}

function noise(audio: BaseAudioContext, seconds: number, channels = 1): AudioBuffer {
  const buffer = audio.createBuffer(channels, audio.sampleRate * seconds, audio.sampleRate)
  for (let channel = 0; channel < channels; channel++) {
    const samples = buffer.getChannelData(channel)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  }
  return buffer
}
