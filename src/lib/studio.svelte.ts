import { simplifyRoute, type Place } from './geography.ts'
import {
  boatAt,
  listeningPlace,
  notesBetween,
  sunsetEntrances,
  voicesAt,
  wholeSong,
} from './hearing.ts'
import { ALL_LIGHTS, COASTS, type CoastId } from './lights/coasts.ts'
import type { Light } from './lights/light.ts'
import type { Voice } from './music/composer.ts'
import type { Instrument } from './music/instruments.ts'
import { speedOf } from './music/light-clock.ts'
import { midiFile } from './music/midi.ts'
import { Player } from './music/player.ts'
import { savedSongs, storeSongs, type SavedSong } from './saved-songs.ts'
import { readSong, writeSong } from './sharing.ts'
import {
  balancedMix,
  MOST_LIGHTS,
  ROUTE_POINTS,
  starterSong,
  type Mode,
  type Song,
} from './song.ts'

/** The song on the page and everything that can be done with it. */
export class Studio {
  song = $state<Song>(starterSong())
  isPlaying = $state(false)
  saved = $state<SavedSong[]>([])
  /** The lights in the list beside the map. */
  listed = $state.raw<Light[]>([])
  /** The lights that were there before "Clear" or "Surprise me", to be able to go back. */
  private before = $state<string[] | null>(null)

  readonly coast = $derived(COASTS[this.song.coast])
  readonly isFull = $derived(this.song.picked.length >= MOST_LIGHTS)
  readonly canUndo = $derived(this.before !== null)
  readonly entrances = $derived(
    this.song.atSunset && this.song.mode === 'choose'
      ? sunsetEntrances(this.song.picked, new Date())
      : new Map<string, number>(),
  )

  private player = new Player(
    (from, to) => notesBetween(this.song, this.entrances, from, to),
    speedOf(this.song.beatsPerMinute),
  )

  constructor() {
    this.hear() // so that the list is there before the map is
  }

  /** Light seconds since the song started. The lights also blink when nothing plays. */
  get time() {
    return this.player.clock.now()
  }

  /** What can be heard right now. Also keeps the list beside the map up to date. */
  hear(): Voice[] {
    const voices = voicesAt(this.song, this.time, this.entrances)
    const lights = voices.map((voice) => voice.light)
    const isSame =
      lights.length === this.listed.length && lights.every((light, i) => light === this.listed[i])
    if (!isSame) this.listed = lights
    return voices
  }

  get ear(): Place {
    return listeningPlace(this.song, this.time)
  }

  get boat(): Place | null {
    return this.song.mode === 'sail' ? boatAt(this.song.route, this.time) : null
  }

  async toggle() {
    if (this.isPlaying) return this.stop()
    this.isPlaying = true
    await this.player.play()
  }

  stop() {
    this.isPlaying = false
    this.player.stop()
  }

  // The whole song

  open(song: Song) {
    this.song = song
    this.before = null
    this.player.setSpeed(speedOf(song.beatsPerMinute))
    this.player.setFog(song.fog / 100)
    this.hear()
  }

  setTempo(beatsPerMinute: number) {
    this.song.beatsPerMinute = beatsPerMinute
    this.player.setSpeed(speedOf(beatsPerMinute))
  }

  setFog(fog: number) {
    this.song.fog = fog
    this.player.setFog(fog / 100)
  }

  setMode(mode: Mode) {
    this.song.mode = mode
    this.hear()
  }

  /** Goes to another coast. Lights that were picked stay in the song, so a song can have lights of both. */
  visit(coast: CoastId) {
    const { ring, route } = starterSong(coast)
    this.song.coast = coast
    this.song.ring.place = ring.place
    this.song.route = route
  }

  setRoute(route: Place[]) {
    this.song.route = simplifyRoute(route, ROUTE_POINTS)
  }

  // Picking lights

  isPicked(id: string) {
    return this.song.picked.includes(id)
  }

  /** Adds a light, or takes it out again. Returns false if there is no room. */
  pick(id: string): boolean {
    this.before = null
    if (this.isPicked(id)) this.song.picked = this.song.picked.filter((other) => other !== id)
    else if (this.isFull) return false
    else this.song.picked.push(id)
    return true
  }

  /** Turns the lights in the ring into a song. */
  keepRing() {
    const lights = this.hear().map((voice) => voice.light.id)
    this.replacePicked(lights.slice(0, MOST_LIGHTS))
    this.setMode('choose')
  }

  surprise() {
    const shuffled = [...this.coast.lights].sort(() => Math.random() - 0.5)
    this.replacePicked(balancedMix(shuffled))
  }

  clear() {
    this.replacePicked([])
  }

  undo() {
    if (this.before) this.song.picked = this.before
    this.before = null
  }

  private replacePicked(picked: string[]) {
    this.before = this.song.picked
    this.song.picked = picked
  }

  // Changing single lights

  setInstrument(light: Light, instrument: Instrument) {
    this.song.instruments[light.id] = instrument
  }

  setVolume(light: Light, volume: number) {
    this.song.volumes[light.id] = volume
  }

  toggleMute({ id }: Light) {
    const { muted } = this.song
    this.song.muted = muted.includes(id) ? muted.filter((other) => other !== id) : [...muted, id]
  }

  // Saving and sharing

  loadSaved() {
    this.saved = savedSongs()
  }

  /** Saves the song under its title, over an older one with the same title. Returns false if the browser won't. */
  save(): boolean {
    const title = this.song.title.trim() || `Song ${this.saved.length + 1}`
    this.song.title = title
    const others = this.saved.filter((song) => song.title !== title)
    this.saved = [{ title, link: writeSong(this.song) }, ...others]
    return storeSongs(this.saved)
  }

  openSaved({ link }: SavedSong) {
    const song = readSong(link)
    if (song) this.open(song)
  }

  forget(song: SavedSong) {
    this.saved = this.saved.filter((other) => other !== song)
    storeSongs(this.saved)
  }

  get link() {
    return writeSong(this.song)
  }

  midi(): Uint8Array {
    const { beatsPerMinute, title } = this.song
    return midiFile(
      wholeSong(this.song, this.entrances),
      beatsPerMinute,
      title || 'Sounds of Light',
    )
  }
}

/** For finding a light by its name, whatever coast it is on. */
export function lightsNamed(words: string): Light[] {
  const wanted = plain(words)
  return wanted ? ALL_LIGHTS.filter((light) => plain(light.name).includes(wanted)) : []
}

/** Without capitals and accents, so that "ile" finds "Île". */
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
