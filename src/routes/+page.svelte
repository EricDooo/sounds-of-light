<script lang="ts">
  import { goto } from '$app/navigation'
  import { onMount } from 'svelte'
  import LightList from '#lib/components/LightList.svelte'
  import PlayBar from '#lib/components/PlayBar.svelte'
  import SeaMap from '#lib/components/SeaMap.svelte'
  import SongShelf from '#lib/components/SongShelf.svelte'
  import { downloadWorld, WORLD_FILES } from '#lib/lights/download.ts'
  import { DESTINATIONS, isDestination, WHOLE_WORLD } from '#lib/places.ts'
  import { latestSong, rememberLatest } from '#lib/saved-songs.ts'
  import { readSong, writeSong } from '#lib/sharing.ts'
  import { MOST_LIGHTS, starterSong } from '#lib/song.ts'
  import { Studio } from '#lib/studio.svelte.ts'

  const HINTS = {
    listen: 'Drag the ring, or tap a coast, to hear the lights there.',
    choose: 'Tap lighthouses to add them to your song.',
    sail: 'Draw a route on the sea. The boat hears each light as it passes.',
  }
  const FULL = `Your song is full at ${MOST_LIGHTS} lights. Tap one to take it out.`
  const FAILED = "The lights didn't arrive. Reload the page to try again."
  const REMEMBER_AFTER = 400 // milliseconds

  const studio = new Studio()
  let map: SeaMap
  let hasFailed = $state(false)
  let triedToOverfill = $state(false)
  const hint = $derived.by(() => {
    if (hasFailed) return FAILED
    const { mode } = studio.song
    return triedToOverfill && studio.isFull && mode === 'choose' ? FULL : HINTS[mode]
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
    content="Every lighthouse flashes in its own pattern. Choose from thousands around the world, listen in to a stretch of coast, or sail past them, and hear the patterns become music."
  />
  {#each WORLD_FILES as file (file)}
    <link rel="preload" href={file} as="fetch" crossorigin="anonymous" />
  {/each}
  <link rel="canonical" href="https://ericdoo.com/soundsoflight/" />
</svelte:head>

<svelte:window onhashchange={openLink} onkeydown={pressKey} />

<main>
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
  </section>

  <aside>
    <div class="scroller"><LightList {studio} onfull={() => (triedToOverfill = true)} /></div>
    <SongShelf {studio} />
  </aside>

  <footer>
    <PlayBar {studio} />
    <p>
      Flash patterns © <a href="https://www.openstreetmap.org/copyright">
        OpenStreetMap contributors
      </a>, airport beacons from OurAirports, coastlines from Natural Earth. Charts don't record
      when each light starts its cycle, so the starting points are made up.
    </p>
  </footer>
</main>

<style>
  main {
    display: grid;
    grid-template: minmax(0, 1fr) auto / minmax(0, 1fr) 370px;
    height: 100%;
  }

  .map {
    position: relative;
    overflow: hidden;
  }

  header {
    position: absolute;
    top: 16px;
    left: 20px;
    max-width: min(400px, calc(100% - 160px));
    /* Keeps the words readable when a coast is behind them. */
    text-shadow:
      0 0 3px var(--sea),
      0 0 8px var(--sea),
      0 0 16px var(--sea);
    pointer-events: none;
  }

  h1 {
    margin: 0;
    font-size: 36px;
    font-weight: 800;
    line-height: 1.05;
  }

  header p {
    margin: 6px 0 0;
    color: var(--soft);
    font-size: 17px;
  }

  .corner {
    position: absolute;
    top: 16px;
    right: 14px;
    display: grid;
    gap: 6px;
    justify-items: end;
  }

  .corner select {
    width: 92px; /* or it would be as wide as its longest coast, over the title */
  }

  .corner button {
    width: 44px;
    padding: 0;
    font-size: 22px;
  }

  aside {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--deep);
  }

  .scroller {
    overflow-y: auto;
    flex: 1;
    padding: 14px 16px;
  }

  aside > :global(section) {
    padding: 12px 16px;
    border-top: 1px solid var(--rule);
  }

  footer {
    grid-column: 1 / -1;
    padding: 10px 20px 8px;
    background: var(--deep);
    border-top: 1px solid var(--rule);
  }

  footer p {
    margin: 4px 0 0;
    color: var(--soft);
    font-size: 13.5px;
  }

  @media (max-width: 860px) {
    main {
      display: flex;
      flex-direction: column;
      height: auto;
    }

    .map {
      height: 46svh;
      min-height: 300px;
    }

    footer {
      padding: 10px 16px 8px;
    }

    aside {
      order: 3; /* after the play bar */
      overflow: visible;
    }

    .scroller {
      overflow: visible;
    }

    header {
      top: 12px;
      left: 16px;
    }

    h1 {
      font-size: 30px;
    }

    header p {
      font-size: 16px;
    }
  }
</style>
