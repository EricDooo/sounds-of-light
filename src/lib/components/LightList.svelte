<script lang="ts">
  import { coastOf } from '../lights/coasts.ts'
  import type { Light } from '../lights/light.ts'
  import { lightsNamed, type Studio } from '../studio.svelte.ts'
  import LightRow from './LightRow.svelte'

  let { studio, onfull }: { studio: Studio; onfull: () => void } = $props()

  const MOST_FOUND = 5
  const lights = $derived(studio.listed)
  const isChoosing = $derived(studio.song.mode === 'choose')
  let wanted = $state('')
  const found = $derived(
    lightsNamed(wanted)
      .filter((light) => !studio.isPicked(light.id))
      .slice(0, MOST_FOUND),
  )

  const EMPTY = {
    listen: 'No lights here. Move the ring closer to the coast.',
    choose: 'Tap a light on the map, look one up by name, or press Surprise me.',
    sail: 'Open sea. The next light fades in as the boat gets closer.',
  }

  function add(light: Light) {
    if (!studio.pick(light.id)) return onfull()
    if (light.kind === 'airport') studio.song.airports = true
    if (coastOf(light) !== studio.coast) studio.visit(coastOf(light).id)
    wanted = ''
  }
</script>

<div class="head">
  <h2 aria-live="polite">
    {lights.length}
    {lights.length === 1 ? 'light' : 'lights'}
    {isChoosing ? 'in your song' : 'in the ring'}
  </h2>
  {#if !isChoosing}
    <button onclick={() => studio.keepRing()} disabled={!lights.length}>Keep these</button>
  {/if}
</div>

{#if isChoosing}
  <div class="tools">
    <button onclick={() => studio.surprise()}>Surprise me</button>
    {#if studio.canUndo}
      <button onclick={() => studio.undo()}>Undo</button>
    {:else}
      <button onclick={() => studio.clear()} disabled={!lights.length}>Clear</button>
    {/if}
    <label><input type="checkbox" bind:checked={studio.song.atSunset} />Start at sunset</label>
  </div>
  <input
    class="search"
    type="search"
    placeholder="Add a light by name"
    aria-label="Add a light by name"
    bind:value={wanted}
  />
  {#if wanted.trim()}
    <ul class="found">
      {#each found as light (light.id)}
        <li>
          <button onclick={() => add(light)}>
            {light.name}<small>{coastOf(light).name}</small>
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
    <li class="empty">{EMPTY[studio.song.mode]}</li>
  {/each}
</ul>

<style>
  .head,
  .tools {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
  }

  .tools {
    justify-content: flex-start;
    margin-top: 8px;
  }

  .tools label {
    display: flex;
    gap: 7px;
    align-items: center;
    min-height: 44px;
  }

  .search {
    width: 100%;
    margin-top: 8px;
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .lights {
    margin-top: 10px;
  }

  .found button {
    display: flex;
    justify-content: space-between;
    width: 100%;
    margin-top: 4px;
    text-align: left;
  }

  small,
  .empty {
    color: var(--soft);
  }

  .empty {
    padding: 10px 0;
  }
</style>
