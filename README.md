# Sounds of Light

Make music from real lighthouses. Every lighthouse flashes in its own pattern, and here each pattern plays an instrument.

Lives at https://ericdoo.com/soundsoflight/. Made with SvelteKit and TypeScript.

## What it does

- **Listen in:** drag a ring along the coast and hear the lights inside it
- **Choose:** pick up to 12 lights, from both coasts if you like, and give each one an instrument and a volume
- **Sail past:** draw a route, and a boat hears each light as it passes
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

1. **Lights** (`src/lib/lights/`): charts write a light as "Fl(2) 10s", two flashes every ten seconds. `chart.ts` turns that into flashes, and `light.ts` picks the pitch and the instrument that suit the light.
2. **Hearing** (`src/lib/hearing.ts`): which lights can be heard at a moment of the song, and how loud each one is.
3. **Music** (`src/lib/music/`): `composer.ts` turns flashes into notes that fit the chord of the moment (`harmony.ts`). The same song always gives the same notes, so the player and the MIDI file match. `player.ts` hands the notes to the instruments (`instruments.ts`), which are made from plain tones and noise, without recordings.
4. **Map** (`src/lib/map/`): the sea and the land are painted when the map moves, and the lights in every frame.

A song is one plain object (`song.ts`). `studio.svelte.ts` holds the one on the page and everything that can be done with it. The page is `src/routes/+page.svelte` and its parts are in `src/lib/components/`.

- **Light seconds:** patterns are kept in the seconds of the real light. Music runs faster than that: at 90 beats a minute, three times as fast.
- **Shared links** hold the song after the `#`, which browsers don't send to the server. `sharing.ts` writes and reads them. Saved songs are links too, so old links have to keep working.

## Data

- Lighthouses are from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the Open Database License: 191 in Scotland and 138 in Brittany. Many list the exact length of every flash. For the others the lengths are a guess that fits their pattern.
- Airport beacons are from OurAirports and coastlines from Natural Earth, both in the public domain.
- Charts don't record when a light starts its cycle, so the starting points are made up. They are always the same for each light.
