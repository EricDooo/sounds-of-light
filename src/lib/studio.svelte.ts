import { firstTrack, type GenreId } from './genres/index.ts'
import { contains, simplifyRoute, type Bounds, type Place } from './geography.ts'
import {
  boatAt,
  listeningPlace,
  notesBetween,
  sunsetEntrances,
  voicesAt,
  wholeSong,
} from './hearing.ts'
import type { Light } from './lights/light.ts'
import type { Timing } from './lights/pattern.ts'
import { allLights, lightsIn, placeOf } from './lights/world.ts'
import { timingOf, type Voice } from './music/composer.ts'
import { beatKeepers } from './music/beat-keepers.ts'
import { arrangementOf } from './music/arrangement.ts'
import { BEAT } from './music/harmony.ts'
import type { Instrument } from './music/instruments.ts'
import { midiFile } from './music/midi.ts'
import { Player } from './music/player.ts'
import { DESTINATIONS, viewOf, type DestinationId } from './places.ts'
import { savedSongs, storeSongs, type SavedSong } from './saved-songs.ts'
import { readSong, writeSong } from './sharing.ts'
import {
  asPlayed,
  balancedMix,
  hasBackingTrack,
  instrumentOf,
  LIGHTS,
  picksOf,
  ROUTE_POINTS,
  starterSong,
  USUAL_BAND,
  whereIs,
  type Mode,
  type Song,
} from './song.ts'

/** The song on the page and everything that can be done with it. */
export class Studio {
  song = $state<Song>(starterSong())
  isPlaying = $state(false)
  /** Whether the lights have arrived. Until then there is nothing to play. */
  isReady = $state(false)
  /** Where the map should go. */
  destination = $state.raw<Bounds>(DESTINATIONS.scotland.bounds as Bounds)
  /** What the map shows. It is moved around freely, so this is often somewhere else. */
  shown = $state.raw<Bounds>(DESTINATIONS.scotland.bounds as Bounds)
  saved = $state<SavedSong[]>([])
  /** The lights in the list beside the map. */
  listed = $state.raw<Light[]>([])
  /** The lights that were there before "Clear" or "Surprise me", to be able to go back. */
  private before = $state<string[] | null>(null)

  readonly isFull = $derived(this.song.picked.length >= this.song.most)
  readonly canUndo = $derived(this.before !== null)
  private readonly keepers = $derived(beatKeepers(this.song, this.listed))
  readonly entrances = $derived(
    this.song.atSunset && this.song.mode === 'choose'
      ? sunsetEntrances(picksOf(this.song), new Date())
      : new Map<string, number>(),
  )

  private player = new Player(
    (from, to) => notesBetween(this.song, this.entrances, from, to),
    arrangementOf(this.song),
    this.song.beatsPerMinute,
  )

  /** Light seconds since the song started. The lights also blink when nothing plays. */
  get time() {
    return this.player.clock.now()
  }

  /** What a light plays right now. */
  instrumentOf(light: Light): Instrument {
    return this.keepers.get(light.id)?.instrument ?? instrumentOf(this.song, light)
  }

  /** How its flashes are moved onto the beat, for the map and the list to flash when the notes play. */
  timingOf(light: Light): Timing {
    const part = this.keepers.get(light.id) ?? { instrument: instrumentOf(this.song, light) }
    return timingOf(arrangementOf(this.song), asPlayed(this.song).inTime, part)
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

  /** How far the band is into its beat, from 0 to 1. Null if it isn't playing. */
  get beat(): number | null {
    return this.isPlaying && hasBackingTrack(this.song) ? (Math.max(0, this.time) / BEAT) % 1 : null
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
    this.isReady = true
    this.song = song
    this.destination = whereIs(song)
    this.before = null
    this.setStyle()
    this.player.setFog(song.fog / 100)
    this.hear()
  }

  setTempo(beatsPerMinute: number) {
    this.song.beatsPerMinute = beatsPerMinute
    this.setStyle()
  }

  setRealTime(isOn: boolean) {
    this.song.realTime = isOn
    this.setStyle()
  }

  private setStyle() {
    this.player.setStyle(arrangementOf(this.song), asPlayed(this.song).beatsPerMinute)
  }

  /** Every genre starts with its first backing track. */
  setGenre(genre: GenreId) {
    if (genre === this.song.genre) return this.setRealTime(false)
    this.song.genre = genre
    this.startTrack(firstTrack(genre))
  }

  /** Whoever chooses a backing track wants to hear it, so this also switches it on. */
  setTrack(track: string) {
    this.song.band ||= USUAL_BAND
    if (track === this.song.track) this.setRealTime(false)
    else this.startTrack(track)
  }

  /** The lights go on at the same tempo, by themselves. */
  switchTrackOff() {
    this.song.band = 0
  }

  /** Every track starts at the tempo it was made for. */
  private startTrack(track: string) {
    this.song.track = track
    this.song.realTime = false
    this.setTempo(arrangementOf(this.song).beatsPerMinute)
  }

  /** An empty one is the usual beat. Whoever chooses another one wants to hear it, so the lights move onto it. */
  setBeat(beat: Song['beat']) {
    this.song.beat = beat
    this.song.inTime ||= beat !== ''
    this.setStyle()
  }

  setFog(fog: number) {
    this.song.fog = fog
    this.player.setFog(fog / 100)
  }

  setMode(mode: Mode) {
    this.song.mode = mode
    if (mode === 'listen') this.bringRingIntoView()
    if (mode === 'sail' && !this.song.route.some((place) => contains(this.shown, place))) {
      this.destination = whereIs(this.song)
    }
    this.hear()
  }

  private bringRingIntoView() {
    if (contains(this.shown, this.song.ring.place)) return
    const strongest = lightsIn(this.shown)[0]
    if (strongest) this.song.ring.place = placeOf(strongest)
  }

  /** Goes to another coast, together with the ring and the boat. Lights that were picked stay in the song. */
  visit(id: DestinationId) {
    const { ring, route } = starterSong(id)
    this.song.ring.place = ring.place
    this.song.route = route
    this.destination = [...DESTINATIONS[id].bounds] as Bounds // a new one, or going back to it does nothing
  }

  setRoute(route: Place[]) {
    this.song.route = simplifyRoute(route, ROUTE_POINTS)
  }

  // Picking lights

  isPicked(id: string) {
    return picksOf(this.song).includes(id)
  }

  /** Adds a light, or takes it out again. Returns false if there is no room. */
  pick(id: string): boolean {
    this.before = null
    if (this.isPicked(id)) this.song.picked = picksOf(this.song).filter((other) => other !== id)
    else if (this.isFull) return false
    else this.song.picked.push(id)
    this.hear()
    return true
  }

  /** Adds a light that was looked up by its name, and goes there. */
  add(light: Light): boolean {
    if (!this.pick(light.id)) return false
    if (light.kind === 'airport') this.song.airports = true
    if (!contains(this.shown, placeOf(light))) this.destination = [...viewOf([placeOf(light)])]
    return true
  }

  /** Turns the lights in the ring into a song. */
  keepRing() {
    const lights = this.hear().map((voice) => voice.light.id)
    // In a song, airports count as lights, so there has to be room for them too.
    this.song.most = Math.min(LIGHTS.most, Math.max(this.song.most, lights.length))
    this.replacePicked(lights.slice(0, this.song.most))
    this.setMode('choose')
  }

  /** Mixes some of the lights on the map. */
  surprise() {
    const shuffled = lightsIn(this.shown).sort(() => Math.random() - 0.5)
    this.replacePicked(balancedMix(shuffled, this.song.most))
  }

  clear() {
    this.replacePicked([])
  }

  undo() {
    if (this.before) this.song.picked = this.before
    this.before = null
    this.hear()
  }

  private replacePicked(picked: string[]) {
    this.before = this.song.picked
    this.song.picked = picked
    this.hear()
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
    const { beatsPerMinute, title } = asPlayed(this.song)
    return midiFile(
      wholeSong(this.song, this.entrances),
      beatsPerMinute,
      title || 'Sounds of Light',
    )
  }
}

/** For finding a light anywhere in the world. Names that start with the words come first. */
export function lightsNamed(words: string): Light[] {
  const wanted = plain(words)
  if (!wanted) return []
  const found = allLights()
    .map((light) => ({ light, at: plain(light.name).indexOf(wanted) }))
    .filter(({ at, light }) => at >= 0 && !light.name.startsWith('Near '))
  return found.sort((a, b) => Number(a.at > 0) - Number(b.at > 0)).map(({ light }) => light)
}

/** Without capitals and accents, so that "ile" finds "Île". */
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
