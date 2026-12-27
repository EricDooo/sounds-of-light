<script lang="ts">
  import { goto } from '$app/navigation'
  import { onMount } from 'svelte'
  import Explanation from '#lib/components/Explanation.svelte'
  import GenreCrate from '#lib/components/GenreCrate.svelte'
  import LightCard from '#lib/components/LightCard.svelte'
  import LightList from '#lib/components/LightList.svelte'
  import Mix from '#lib/components/Mix.svelte'
  import ModeTabs from '#lib/components/ModeTabs.svelte'
  import PlayButton from '#lib/components/PlayButton.svelte'
  import SeaMap from '#lib/components/SeaMap.svelte'
  import SongShelf from '#lib/components/SongShelf.svelte'
  import TrackPicker from '#lib/components/TrackPicker.svelte'
  import { genreOf } from '#lib/genres/index.ts'
  import { downloadWorld, WORLD_FILES } from '#lib/lights/download.ts'
  import { styleOf } from '#lib/looks.ts'
  import { DESTINATIONS, isDestination, WHOLE_WORLD } from '#lib/places.ts'
  import { latestSong, rememberLatest } from '#lib/saved-songs.ts'
  import { readSong, writeSong } from '#lib/sharing.ts'
  import { LIGHTS, starterSong } from '#lib/song.ts'
  import { Studio } from '#lib/studio.svelte.ts'

  const HINTS = {
    listen: 'Drag the ring, or tap a coast, to hear the lights there.',
    choose: 'Tap lighthouses to add them to your song.',
    sail: 'Draw a route on the sea. The boat hears each light as it passes.',
  }
  const REAL_TIME = 'Real time: every light plays just as it flashes at sea.'
  const FAILED = "The lights didn't arrive. Reload the page to try again."
  const REMEMBER_AFTER = 400 // milliseconds

  const studio = new Studio()
  const look = $derived(genreOf(studio.song.genre).look)
  let map: SeaMap
  let hasFailed = $state(false)
  let triedToOverfill = $state(false)
  const hint = $derived.by(() => {
    if (hasFailed) return FAILED
    const { mode, most, realTime } = studio.song
    if (!triedToOverfill || !studio.isFull || mode !== 'choose')
      return realTime && studio.isPlaying ? REAL_TIME : HINTS[mode]
    const wayOut = most < LIGHTS.most ? 'Allow more under "Max lights", or tap' : 'Tap'
    return `Your song is full at ${most}. ${wayOut} one to take it out.`
  })

  onMount(() => {
    studio.loadSaved()
    downloadWorld()
      .then(() => studio.open(readSong(location.hash) ?? latestSong() ?? starterSong()))
      .catch(() => (hasFailed = true))
    return () => studio.stop()
  })

  $effect(() => {
    if (!studio.isReady) return
    const song = $state.snapshot(studio.song)
    const timer = setTimeout(() => {
      rememberLatest(song)
      // The song isn't the one from the link any more, and the link would bring the old one back on a reload.
      if (location.hash && location.hash !== writeSong(song)) {
        void goto(location.pathname, { shallow: true, replace: true, reset: false })
      }
    }, REMEMBER_AFTER)
    return () => clearTimeout(timer)
  })

  // What shows when a phone scrolls past the end of the page
  $effect(() => {
    document.body.style.background = look.panel
  })

  /** Someone pasted another link into the address bar. */
  function openLink() {
    const song = readSong(location.hash)
    if (song) studio.open(song)
  }

  /** The menu only takes the map somewhere, so it goes back to "Go to" afterwards. */
  function goTo(event: Event & { currentTarget: HTMLSelectElement }) {
    const { value } = event.currentTarget
    if (isDestination(value)) studio.visit(value)
    else studio.destination = [...WHOLE_WORLD]
    event.currentTarget.value = ''
  }

  function pressKey(event: KeyboardEvent) {
    const isOnControl =
      event.target instanceof Element && event.target.closest('button, input, select, summary')
    if (event.key !== ' ' || isOnControl) return
    event.preventDefault()
    void studio.toggle()
  }
</script>

<svelte:head>
  <title>Sounds of Light: make music from real lighthouses</title>
  <meta
    name="description"
    content="Every lighthouse flashes in its own pattern. Pick a genre, from hip hop to metal, and thousands of real lights around the world play along."
  />
  {#each WORLD_FILES as file (file)}
    <link rel="preload" href={file} as="fetch" crossorigin="anonymous" />
  {/each}
  <meta name="theme-color" content={look.panel} />
  <link rel="canonical" href="https://ericdoo.com/soundsoflight/" />
</svelte:head>

<svelte:window onhashchange={openLink} onkeydown={pressKey} />

<main style={styleOf(look)}>
  <section class="map" aria-label="Map">
    <SeaMap bind:this={map} {studio} onfull={() => (triedToOverfill = true)} />
    <header>
      <h1>Sounds of Light</h1>
      <p aria-live="polite">{hint}</p>
    </header>
    <div class="corner">
      <select aria-label="Go to a coast" value="" onchange={goTo}>
        <option value="" disabled>Go to</option>
        <option value="world">Whole world</option>
        {#each Object.entries(DESTINATIONS) as [id, { name }] (id)}
          <option value={id}>{name}</option>
        {/each}
      </select>
      <button aria-label="Zoom in" onclick={() => map.zoom(1.5)}>+</button>
      <button aria-label="Zoom out" onclick={() => map.zoom(1 / 1.5)}>−</button>
    </div>
    <details>
      <summary>
        Lights © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>,
        more
      </summary>
      <p>
        The flash patterns are real. Airport beacons are from OurAirports and coastlines from
        Natural Earth. Charts don't record when a light starts its cycle, so the starting points are
        made up.
      </p>
    </details>
  </section>

  <div class="tracks"><TrackPicker {studio} /></div>

  <aside>
    <ModeTabs {studio} />
    <div class="scroller"><LightList {studio} onfull={() => (triedToOverfill = true)} /></div>
    <SongShelf {studio} />
  </aside>

  <div class="mix"><Mix {studio} /></div>

  <footer>
    <PlayButton {studio} />
    <GenreCrate {studio} />
  </footer>

  <Explanation />
  <LightCard {studio} />
</main>

<style>
  main {
    display: grid;
    grid-template:
      'map aside' minmax(0, 1fr)
      'tracks aside' auto
      'mix aside' auto
      'foot foot' auto / minmax(0, 1fr) 390px;
    height: 100%;
    color: var(--ink);
    background: var(--panel);
  }

  .map {
    position: relative;
    overflow: hidden;
    grid-area: map;
    background: var(--sea);
  }

  header {
    position: absolute;
    top: 16px;
    left: 22px;
    max-width: min(440px, calc(100% - 150px));
    /* Keeps the words readable when a coast is behind them. */
    text-shadow:
      0 0 3px var(--sea),
      0 0 8px var(--sea),
      0 0 16px var(--sea);
    pointer-events: none;
  }

  h1 {
    margin: 0;
    font-family: var(--lettering);
    font-size: var(--title-size);
    font-weight: 400;
    line-height: 1.1;
  }

  header p {
    margin: 6px 0 0;
    font-size: 17px;
  }

  .corner {
    position: absolute;
    top: 16px;
    right: 16px;
    display: grid;
    gap: 5px;
    justify-items: end;
  }

  .corner > * {
    min-height: 44px;
    background: var(--panel);
  }

  .corner > :hover {
    background: var(--land);
  }

  .corner select {
    width: 92px; /* or it would be as wide as its longest coast, over the title */
  }

  .corner button {
    width: 44px;
    padding: 0;
    font-size: 24px;
  }

  details {
    position: absolute;
    right: 0;
    bottom: 0;
    max-width: 330px;
    padding: 2px 9px;
    color: var(--soft);
    background: var(--panel);
    font-size: 13.5px;
  }

  summary {
    list-style: none;
    cursor: pointer;
  }

  details p {
    margin: 4px 0 8px;
    color: var(--ink);
    font-size: 15.5px;
  }

  .tracks {
    grid-area: tracks;
    padding: 0 22px;
  }

  .mix {
    grid-area: mix;
    padding: 4px 22px;
  }

  aside {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    grid-area: aside;
  }

  .scroller {
    overflow-y: auto;
    flex: 1;
    scrollbar-color: var(--land) transparent;
    scrollbar-width: thin;
  }

  aside > :global(section) {
    padding: 10px 18px 12px;
    border-top: 1px solid var(--land);
  }

  footer {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 12px;
    grid-area: foot;
    padding: 10px 22px;
    background: var(--panel);
    border-top: 1px solid var(--land);
  }

  @media (max-width: 860px) {
    main {
      display: flex;
      flex-direction: column;
      height: auto;
      min-height: 100%;
      padding-bottom: 122px; /* the play button and the genres stay at the bottom of the screen */
    }

    .map {
      flex: none;
      height: 50svh;
      min-height: 300px;
    }

    header {
      top: 12px;
      left: 16px;
      max-width: calc(100% - 128px);
    }

    h1 {
      font-size: calc(var(--title-size) * 0.72);
    }

    header p {
      font-size: 16px;
    }

    .scroller,
    aside {
      overflow: visible;
    }

    .tracks {
      padding: 0 18px;
    }

    .mix {
      padding: 10px 18px;
      border-top: 1px solid var(--land);
    }

    footer {
      position: fixed;
      right: 0;
      bottom: 0;
      left: 0;
      z-index: 2;
      padding: 8px 0 8px 12px;
    }
  }
</style>
