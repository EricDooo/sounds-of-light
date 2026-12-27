<script lang="ts">
  import { explain } from '../explaining.svelte.ts'
  import { genreOf } from '../genres/index.ts'
  import { arrangementOf, hasBand } from '../music/arrangement.ts'
  import { hasBackingTrack } from '../song.ts'
  import type { Studio } from '../studio.svelte.ts'

  let { studio }: { studio: Studio } = $props()

  const song = $derived(studio.song)
  /** The one of ambient that has nothing in it is the same as Off. */
  const tracks = $derived(
    Object.entries(genreOf(song.genre).tracks).filter(([track]) =>
      hasBand(arrangementOf({ genre: song.genre, track })),
    ),
  )
  const chosen = $derived(hasBackingTrack(song) ? song.track : null)

  /** In a narrow window the buttons scroll, and the chosen one may be out of sight. */
  let row = $state<HTMLElement>()
  let width = $state(0)
  $effect(() => {
    const button = row?.querySelector<HTMLElement>(`[value=${chosen ?? 'off'}]`)?.parentElement
    if (row && button) row.scrollLeft = button.offsetLeft - (width - button.offsetWidth) / 2
  })
</script>

<!-- The moods of the first version have only one. -->
{#if tracks.length > 1}
  <section>
    <span id="backing">Backing track</span>
    <div role="radiogroup" aria-labelledby="backing" bind:this={row} bind:clientWidth={width}>
      <label {@attach explain('You hear only the lights.', { onTap: false })}>
        <input
          type="radio"
          name="track"
          value="off"
          checked={chosen === null}
          onclick={() => studio.switchTrackOff()}
        />Off
      </label>
      {#each tracks as [id, { name, about, beatsPerMinute }] (`${song.genre} ${id}`)}
        <label {@attach explain(`${about} ${beatsPerMinute} beats a minute.`, { onTap: false })}>
          <input
            type="radio"
            name="track"
            value={id}
            checked={chosen === id}
            onclick={() => studio.setTrack(id)}
          />{name}
        </label>
      {/each}
    </div>
  </section>
{/if}

<style>
  section {
    display: flex;
    gap: 12px;
    align-items: center;
    padding-top: 10px;
  }

  div {
    --height: 32px;
    position: relative;
    display: grid;
    grid-template-rows: repeat(2, var(--height));
    grid-auto-flow: column;
    grid-auto-columns: auto;
    gap: 4px;
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: none;
  }

  label {
    position: relative;
    display: grid;
    place-items: center;
    padding: 0 12px;
    background: color-mix(in srgb, var(--ink) 11%, transparent);
    border-radius: 3px;
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
  }

  label:hover {
    background: color-mix(in srgb, var(--ink) 20%, transparent);
  }

  label:has(:checked) {
    color: var(--on-accent);
    background: var(--accent);
  }

  label:has(:focus-visible) {
    outline: 2px solid var(--ink);
    outline-offset: -2px;
  }

  input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  @media (max-width: 860px) {
    section {
      display: block;
      padding-bottom: 10px;
    }

    div {
      --height: 44px;
      padding-top: 6px;
    }
  }
</style>
