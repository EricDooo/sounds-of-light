import { AMBIENT, DARK, DREAMY } from './ambient.ts'
import { CHIPTUNE } from './chiptune.ts'
import { CLASSICAL } from './classical.ts'
import { COUNTRY } from './country.ts'
import { DNB } from './dnb.ts'
import { DUB } from './dub.ts'
import { DUBSTEP } from './dubstep.ts'
import { FUNK } from './funk.ts'
import type { Genre } from './genre.ts'
import { HIPHOP } from './hiphop.ts'
import { HOUSE } from './house.ts'
import { JAZZ } from './jazz.ts'
import { LATIN } from './latin.ts'
import { LOFI } from './lofi.ts'
import { METAL } from './metal.ts'
import { RNB } from './rnb.ts'
import { ROCK } from './rock.ts'
import { SHANTY } from './shanty.ts'
import { SYNTHWAVE } from './synthwave.ts'

/** The ones to choose from, in this order. Links hold these names, so they have to stay the same. */
const ON_THE_PAGE = {
  hiphop: HIPHOP,
  lofi: LOFI,
  funk: FUNK,
  house: HOUSE,
  dnb: DNB,
  synthwave: SYNTHWAVE,
  dub: DUB,
  metal: METAL,
  chiptune: CHIPTUNE,
  jazz: JAZZ,
  rock: ROCK,
  latin: LATIN,
  dubstep: DUBSTEP,
  rnb: RNB,
  country: COUNTRY,
  classical: CLASSICAL,
  shanty: SHANTY,
  ambient: AMBIENT,
}

/** The first version had moods instead of genres. Songs from then keep their chords, but nobody can choose these. */
const FROM_FIRST_VERSION = { dark: DARK, dreamy: DREAMY }

export const GENRES = { ...ON_THE_PAGE, ...FROM_FIRST_VERSION }
export type GenreId = keyof typeof GENRES
export const GENRE_IDS = Object.keys(ON_THE_PAGE) as GenreId[]

export const genreOf = (id: GenreId): Genre => GENRES[id]
export const isGenre = (text: string): text is GenreId => Object.hasOwn(GENRES, text)

export const isTrack = (genre: GenreId, text: string) => Object.hasOwn(genreOf(genre).tracks, text)
export const firstTrack = (genre: GenreId) => Object.keys(genreOf(genre).tracks)[0]!
