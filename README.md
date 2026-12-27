# Sounds of Light

Make music from real lighthouses, all around the world. Every lighthouse flashes in its own pattern, and here each pattern plays an instrument.

Lives at https://ericdoo.com/soundsoflight/. Made with SvelteKit and TypeScript.

## What it does

- **Listen in:** drag a ring along the coast and hear the lights inside it
- **Choose:** pick up to 12 lights on the map or by name, from any coasts you like, and give each one an instrument and a volume
- **Sail past:** draw a route, and a boat hears each light as it passes
- **Go to:** twelve coasts with a boat trip ready to play, or the whole world
- **Start at sunset:** the chosen lights come on one by one, in the order it gets dark there tonight
- **Airport beats:** airport beacons send their name in Morse code, which plays as drums
- **Fog**, tempo and mood change the whole song
- Songs can be saved in the browser, shared as a link, or downloaded as a MIDI file with one track for each light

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

1. **Lights** (`src/lib/lights/`): the page downloads the lights and the land once, as two files, and `world.ts` finds the lights in or around a place. Charts write a light as "Fl(2) 10s", two flashes every ten seconds. `chart.ts` turns that into flashes, and `light.ts` picks the pitch and the instrument that suit the light.
2. **Hearing** (`src/lib/hearing.ts`): which lights can be heard at a moment of the song, and how loud each one is.
3. **Music** (`src/lib/music/`): `composer.ts` turns flashes into notes that fit the chord of the moment (`harmony.ts`). The same song always gives the same notes, so the player and the MIDI file match. `player.ts` hands the notes to the instruments (`instruments.ts`), which are made from plain tones and noise, without recordings.
4. **Map** (`src/lib/map/`): the sea and the land are painted when the map moves, and the lights in every frame. To stay fast, `land-painter.ts` leaves out land beside the window and details too small to see, and the map shows at most 800 lights at once, the strongest first.
5. **Places** (`src/lib/places.ts`): the coasts in the "Go to" menu, each with a view, a spot for the ring and a boat trip.

A song is one plain object (`song.ts`). `studio.svelte.ts` holds the one on the page and everything that can be done with it. The page is `src/routes/+page.svelte` and its parts are in `src/lib/components/`.

- **Light seconds:** patterns are kept in the seconds of the real light. Music runs faster than that: at 90 beats a minute, three times as fast.
- **Shared links** hold the song after the `#`, which browsers don't send to the server. `sharing.ts` writes and reads them. Saved songs are links too, so old links have to keep working.

## Data

- Lighthouses are from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the Open Database License: about 9,400 in 170 countries that can be seen from 6 nautical miles or more. About half list the exact length of every flash. For the others the lengths are a guess that fits their pattern. Lights that never change and lights out of use are left out.
- About 2,700 airport beacons are from OurAirports. Coastlines, lakes and countries are from Natural Earth. Both are in the public domain.
- `tools/` makes the two data files: `downloads.ts` gets the originals, `outlines.ts` simplifies the land and `build-data.ts` chooses the lights and gives them their notes.
- Charts don't record when a light starts its cycle, so the starting points are made up. They are always the same for each light.
