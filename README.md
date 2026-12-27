# Sounds of Light

Make music from real lighthouses, all around the world. Every lighthouse flashes in its own pattern, and here each pattern plays an instrument, alone or over a backing track.

Lives at https://ericdoo.com/soundsoflight/. Made with SvelteKit and TypeScript.

## What it does

- **Eighteen genres:** hip hop, lo-fi, funk, house, drum & bass, synthwave, dub, metal, chiptune, jazz, rock, Latin, dubstep, R&B, country, classical, sea shanty and ambient. Each has its own look, and ten instruments and nine drums for the lights
- **180 backing tracks:** ten for each genre, such as boom bap, trap and drill for hip hop. Each has its own drums, bass, chords and tempo, and the lights follow its chords. New songs start with the backing track off, so that only the lights play
- **Real time:** every light at its true speed, with nothing moved onto the beat and no backing track
- **Listen in:** drag a ring along the coast, from 2 to 140 km around, and hear the lights inside it
- **Choose:** pick lights on the map or by name, from any coasts you like, and give each one an instrument and a volume
- **Sail past:** draw a route, and a boat hears each light as it passes
- **The map:** drag with the right or middle mouse button to move it, in every mode. A right click on a light, on the map or in the list, shows its name, pattern, colour, reach and instrument
- **Go to:** twelve coasts with a boat trip ready to play, or the whole world
- **Start at sunset:** the chosen lights come on one by one, in the order it gets dark there tonight
- **The list:** every light that can be heard, with a button to mute it. A click on its name opens its instrument and volume
- **Max lights:** how many can play at once, from 1 to 100. Usually it is 12
- **Airports:** airport beacons send their name in Morse code, which plays as drums. **Max airports** sets how many join in, from 1 to 20
- **Tempo, backing track and fog** change the whole song. Every slider also takes a typed number, and resting the mouse on a setting explains it
- Songs can be saved in the browser, shared as a link, or downloaded as a MIDI file with one track for each light and each instrument of the backing track

## Develop

- `bun install`, then `bun run dev` and open http://localhost:8147
- Before publishing: `bun run test`, `bun run check` for the types and `bun run format` to tidy the code
- Try the built version: `bun run build`, then `bun run preview`
- Rebuild the light data: `bun run data`. Its downloads are kept in `%LOCALAPPDATA%\sounds-of-light\raw`, outside OneDrive on purpose

## Deploy

Push to `main`. GitHub Actions checks and tests it, builds it and copies `build/` to `~/infra/site/soundsoflight/` on the server, where Caddy (the `ericdoo-infra` repository) serves it behind Cloudflare. No server code or database.

It needs three repository secrets: `DEPLOY_SSH_KEY`, `DEPLOY_HOST` and `DEPLOY_USER`. Until all three are set, the site is tested and built but not published.

## How it works

Everything runs in the browser. SvelteKit makes one plain page at build time.

1. **Lights** (`src/lib/lights/`): the page downloads the lights and the land once, as two files, and `world.ts` finds the lights in or around a place. Charts write a light as "Fl(2) 10s", two flashes every ten seconds. `chart.ts` turns that into flashes, and `light.ts` picks the pitch and the instrument that suit the light. Its colour, its reach, the number of flashes, how often they come and whether it stays on all count. In genres that live from their drums, a few lights keep the beat instead while no backing track is on (`beat.ts`): they share the drums of the track, their flashes move to where it has them, and every pattern is made to fit into a loop.
2. **Hearing** (`src/lib/hearing.ts`): which lights can be heard at a moment of the song, and how loud each one is.
3. **Music** (`src/lib/music/`): `composer.ts` turns flashes into notes that fit the chord of the moment (`harmony.ts`). The same song always gives the same notes, so the player and the MIDI file match. `genres.ts` has what the lights of a genre sound like, and `tracks/` has its backing tracks. `band.ts` turns the lines of a track into the notes of the band. `player.ts` hands the notes to `strike.ts`, which plays them with the instruments (`sounds.ts`) and drums (`drums.ts`). These are made from plain tones and noise, without recordings. `room.ts` is the echo and everything else that happens to the sound as a whole. `crowd.ts` keeps a hundred lights from asking too much of the browser: at most 64 of their notes ring at once, and the one nearest to its end makes room for the next.
4. **Map** (`src/lib/map/`): the sea and the land are painted when the map moves, and the lights in every frame. To stay fast, `land-painter.ts` leaves out land beside the window and details too small to see, and the map shows at most 800 lights at once, the strongest first.
5. **Looks** (`src/lib/looks.ts`): the colours, the lettering and the pattern on the land for each genre, for the page and the map alike. The lights keep their real colours.
6. **Places** (`src/lib/places.ts`): the coasts in the "Go to" menu, each with a view, a spot for the ring and a boat trip.

A song is one plain object (`song.ts`). `studio.svelte.ts` holds the one on the page and everything that can be done with it. The page is `src/routes/+page.svelte` and its parts are in `src/lib/components/`.

- **Light seconds:** patterns are kept in the seconds of the real light. Music runs faster than that: at 90 beats a minute, three times as fast.
- **A new backing track** needs an entry in the file of its genre in `src/lib/music/tracks/`, and a button for it appears by itself. The tests check that its lines are complete.
- **A new genre** needs an entry in `genres.ts`, one in `looks.ts` and a file in `tracks/`.
- **Shared links** hold the song after the `#`, which browsers don't send to the server. `sharing.ts` writes and reads them. Saved songs are links too, so old links have to keep working, and the names of tracks in the code can't change. The first version had moods instead of genres, and two of them live on as hidden genres.

## Data

- Lighthouses are from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the Open Database License: about 9,400 in 170 countries that can be seen from 6 nautical miles or more. About half list the exact length of every flash. For the others the lengths are a guess that fits their pattern. Lights that never change and lights out of use are left out.
- About 2,700 airport beacons are from OurAirports. Coastlines, lakes and countries are from Natural Earth. Both are in the public domain.
- `tools/` makes the two data files: `downloads.ts` gets the originals, `outlines.ts` simplifies the land and `build-data.ts` chooses the lights and gives them their notes.
- Charts don't record when a light starts its cycle, so the starting points are made up. They are always the same for each light.
