import { readSong, writeSong } from './sharing.ts'
import type { Song } from './song.ts'

/** Songs are kept in this browser only, as the links that open them. */
export interface SavedSong {
  title: string
  link: string
}

const SONGS = 'sounds-of-light:songs'
const LATEST = 'sounds-of-light:latest'

export function savedSongs(): SavedSong[] {
  try {
    const songs: unknown = JSON.parse(localStorage.getItem(SONGS) ?? '[]')
    return Array.isArray(songs) ? songs.filter(isSavedSong) : []
  } catch {
    return [] // blocked, in a private window for instance, or not something this site wrote
  }
}

/** Returns false if the browser doesn't allow saving. */
export const storeSongs = (songs: SavedSong[]) => store(SONGS, JSON.stringify(songs))

/** Remembers what was on the page, for the next visit. */
export const rememberLatest = (song: Song) => store(LATEST, writeSong(song))

export function latestSong(): Song | null {
  try {
    return readSong(localStorage.getItem(LATEST) ?? '')
  } catch {
    return null
  }
}

function store(name: string, text: string): boolean {
  try {
    localStorage.setItem(name, text)
    return true
  } catch {
    return false
  }
}

const isSavedSong = (song: Partial<SavedSong> | null): song is SavedSong =>
  typeof song?.title === 'string' && typeof song.link === 'string' && readSong(song.link) !== null
