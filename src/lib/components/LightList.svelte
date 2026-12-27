<script lang="ts">
  import type { Light } from '../lights/light.ts'
  import { LIGHTS, RING_SIZES } from '../song.ts'
  import { lightsNamed, type Studio } from '../studio.svelte.ts'
  import LightRow from './LightRow.svelte'

  let { studio, onfull }: { studio: Studio; onfull: () => void } = $props()

  const MOST_FOUND = 6
  const lights = $derived(studio.listed)
  const isChoosing = $derived(studio.song.mode === 'choose')
  let wanted = $state('')
  const found = $derived(
    lightsNamed(wanted)
      .filter((light) => !studio.isPicked(light.id))
      .slice(0, MOST_FOUND),
  )

  const EMPTY = {
    listen: 'No lights here. Move the ring to a coast.',
    choose: 'Tap a light on the map, look one up by name, or press Surprise me.',
    sail: 'Open sea. The next light fades in as the boat gets closer.',
  }

  function add(light: Light) {
    if (studio.add(light)) wanted = ''
    else onfull()
  }
</script>

<div class="head">
  <h2 aria-live="polite">
    {#if studio.isReady}
      {lights.length}
      {lights.length === 1 ? 'light' : 'lights'}
      {isChoosing ? 'in your song' : 'in the ring'}
    {:else}
      Lights on their way
    {/if}
  </h2>
  {#if isChoosing}
    <button onclick={() => studio.surprise()}>Surprise me</button>
    {#if studio.canUndo}
      <button onclick={() => studio.undo()}>Undo</button>
    {:else}
      <button onclick={() => studio.clear()} disabled={!lights.length}>Clear</button>
    {/if}
  {/if}
</div>

<div class="sizes">
  {#if !isChoosing}
    <label>
      Ring size
      <input
        type="range"
        min="0"
        max={RING_SIZES.length - 1}
        value={RING_SIZES.findIndex((size) => size >= studio.song.ring.radius)}
        aria-valuetext="{studio.song.ring.radius} km"
        oninput={(event) =>
          (studio.song.ring.radius = RING_SIZES[event.currentTarget.valueAsNumber]!)}
      />
      <output>{studio.song.ring.radius} km</output>
    </label>
  {/if}
  <label title="How many lights can play at once">
    Max lights
    <input type="range" min={LIGHTS.fewest} max={LIGHTS.most} bind:value={studio.song.most} />
    <output>{studio.song.most}</output>
  </label>
</div>

{#if isChoosing}
  <div class="search">
    <input
      type="search"
      placeholder="Add a light by name"
      aria-label="Add a light by name"
      bind:value={wanted}
    />
    <label title="The lights come on one by one, in the order it gets dark there tonight">
      <input type="checkbox" bind:checked={studio.song.atSunset} />Start at sunset
    </label>
  </div>
  {#if wanted.trim()}
    <ul class="found">
      {#each found as light (light.id)}
        <li>
          <button onclick={() => add(light)}>
            {light.name}<small>{light.country}</small>
          </button>
        </li>
      {:else}
        <li class="empty">No light with that name.</li>
      {/each}
    </ul>
  {/if}
{/if}

<ul class="lights">
  {#each lights as light (light.id)}
    <LightRow {light} {studio} />
  {:else}
    <li class="empty">{studio.isReady ? EMPTY[studio.song.mode] : ''}</li>
  {/each}
</ul>

{#if !isChoosing && lights.length}
  <button class="keep" onclick={() => studio.keepRing()}>Keep these lights as a song</button>
{/if}

<style>
  .head,
  .search {
    display: flex;
    gap: 8px;
    align-items: center;
    min-height: 52px;
    padding: 0 18px;
  }

  h2 {
    flex: 1;
    white-space: nowrap;
  }

  .sizes {
    padding: 0 18px 8px;
  }

  .sizes label {
    display: grid;
    grid-template-columns: 5em minmax(0, 1fr) 3.4em;
    height: 34px;
  }

  .sizes input {
    width: 100%;
  }

  output {
    color: var(--soft);
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  .search {
    gap: 14px;
    padding-bottom: 8px;
  }

  .search [type='search'] {
    flex: 1;
    min-width: 0;
  }

  label {
    display: flex;
    gap: 8px;
    align-items: center;
    white-space: nowrap;
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .found {
    padding: 0 18px 10px;
  }

  .found button {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    margin-top: 3px;
    text-align: left;
  }

  small,
  .empty {
    color: var(--soft);
  }

  .empty {
    padding: 6px 18px 16px;
  }

  .found .empty {
    padding-inline: 0;
  }

  .keep {
    margin: 10px 18px 16px;
  }
</style>
