<script lang="ts">
  import { explain } from '../explaining.svelte.ts'
  import { genreOf } from '../music/genres.ts'
  import type { Studio } from '../studio.svelte.ts'

  let { studio }: { studio: Studio } = $props()

  const song = $derived(studio.song)
  const tracks = $derived(Object.entries(genreOf(song.genre).tracks))
  /** None of them is marked while none can be heard. */
  const chosen = $derived(song.realTime || song.band === 0 ? null : song.track)
</script>

<!-- The moods of the first version have only one. -->
{#if tracks.length > 1}
  <div role="radiogroup" aria-labelledby="backing">
    <span id="backing">Backing track</span>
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
{/if}

<style>
  div {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    align-items: center;
    padding-top: 10px;
  }

  span {
    margin-right: 7px;
  }

  label {
    display: grid;
    place-items: center;
    height: 36px;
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
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  @media (max-width: 860px) {
    div {
      padding-bottom: 10px;
    }

    span {
      width: 100%;
    }

    label {
      flex: 1 0 auto;
      height: 44px;
    }
  }
</style>
