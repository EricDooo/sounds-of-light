<script lang="ts">
  import { asksAbout } from '../asking.svelte.ts'
  import { explain } from '../explaining.svelte.ts'
  import type { Light } from '../lights/light.ts'
  import { AIRPORTS, LIGHTS, RING_SIZES } from '../song.ts'
  import { lightsNamed, type Studio } from '../studio.svelte.ts'
  import LightRow from './LightRow.svelte'
  import Slider from './Slider.svelte'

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
    <button
      onclick={() => studio.surprise()}
      {@attach explain('Picks a mix of lights from the part of the world on the map.')}
    >
      Surprise me
    </button>
    {#if studio.canUndo}
      <button onclick={() => studio.undo()}>Undo</button>
    {:else}
      <button onclick={() => studio.clear()} disabled={!lights.length}>Clear</button>
    {/if}
  {/if}
</div>

<div class="sizes">
  {#if !isChoosing}
    <Slider
      name="Ring size"
      explanation="How far from its middle the ring hears lights. Make it small to pick out a single one."
      unit="km"
      min={RING_SIZES[0]!}
      max={RING_SIZES.at(-1)!}
      stops={RING_SIZES}
      value={studio.song.ring.radius}
      onchange={(radius) => (studio.song.ring.radius = radius)}
    />
  {/if}
  <Slider
    name="Max lights"
    explanation={isChoosing
      ? 'The most lights your song can have. Airports count too.'
      : 'The most lights that can play at once. The ones nearest to the middle go first.'}
    min={LIGHTS.fewest}
    max={LIGHTS.most}
    value={studio.song.most}
    onchange={(most) => (studio.song.most = most)}
  />
  {#if !isChoosing}
    <Slider
      name="Max airports"
      explanation={'The most airport rhythms that can play at once.' +
        (studio.song.airports ? '' : ' Switch on Airports to hear them.')}
      disabled={!studio.song.airports}
      min={AIRPORTS.fewest}
      max={AIRPORTS.most}
      value={studio.song.mostAirports}
      onchange={(most) => (studio.song.mostAirports = most)}
    />
  {/if}
</div>

{#if isChoosing}
  <div class="search">
    <input
      type="search"
      placeholder="Add a light by name"
      aria-label="Add a light by name"
      bind:value={wanted}
    />
    <label
      {@attach explain('The lights come on one by one, in the order it gets dark there tonight.')}
    >
      <input type="checkbox" bind:checked={studio.song.atSunset} />Start at sunset
    </label>
  </div>
  {#if wanted.trim()}
    <ul class="found">
      {#each found as light (light.id)}
        <li {@attach asksAbout(light)}>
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
  <button
    class="keep"
    onclick={() => studio.keepRing()}
    {@attach explain('Puts these lights under Choose, where you can add others and take some out.')}
  >
    Keep these lights as a song
  </button>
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
    --columns: 6em minmax(0, 1fr) 4em;
    padding: 0 18px 8px;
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
