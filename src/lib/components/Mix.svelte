<script lang="ts">
  import { genreOf, hasBand } from '../music/genres.ts'
  import { TEMPO } from '../song.ts'
  import type { Studio } from '../studio.svelte.ts'

  let { studio }: { studio: Studio } = $props()

  const song = $derived(studio.song)
</script>

<div>
  <button
    aria-pressed={song.realTime}
    title="Every light at its true speed, without the band"
    onclick={() => studio.setRealTime(!song.realTime)}
  >
    Real time
  </button>

  <label class:off={song.realTime}>
    Tempo
    <input
      type="range"
      disabled={song.realTime}
      min={TEMPO.slowest}
      max={TEMPO.fastest}
      value={song.beatsPerMinute}
      oninput={(event) => studio.setTempo(event.currentTarget.valueAsNumber)}
    />
    <output>{song.beatsPerMinute}</output>
  </label>

  {#if hasBand(genreOf(song.genre))}
    <label class:off={song.realTime}>
      Band
      <input
        type="range"
        disabled={song.realTime}
        min="0"
        max="100"
        step="5"
        bind:value={song.band}
      />
      <output>{song.band}</output>
    </label>
  {/if}

  <label>
    Fog
    <input
      type="range"
      min="0"
      max="100"
      step="5"
      value={song.fog}
      oninput={(event) => studio.setFog(event.currentTarget.valueAsNumber)}
    />
    <output>{song.fog}</output>
  </label>

  <label class:off={song.realTime}>
    <input type="checkbox" disabled={song.realTime} bind:checked={song.inTime} />On the beat
  </label>
  <label title="The radio beacons of airports play the drums">
    <input type="checkbox" bind:checked={song.airports} />Airports
  </label>
</div>

<style>
  div {
    display: flex;
    flex-wrap: wrap;
    gap: 0 14px;
    justify-content: space-between;
    align-items: center;
  }

  label {
    display: flex;
    gap: 8px;
    align-items: center;
    min-height: 44px;
    white-space: nowrap;
  }

  .off {
    opacity: 0.4;
  }

  button[aria-pressed='true'],
  button[aria-pressed='true']:hover {
    color: var(--on-accent);
    background: var(--accent);
  }

  input[type='range'] {
    width: 68px;
  }

  output {
    min-width: 1.6em;
    color: var(--soft);
    font-variant-numeric: tabular-nums;
  }

  @media (max-width: 520px) {
    div {
      display: grid;
      grid-template-columns: 1fr 1fr;
    }

    button {
      grid-column: 1 / -1;
      margin-bottom: 6px;
    }

    label:has([type='range']) {
      display: grid;
      grid-template-columns: 3.4em minmax(0, 1fr) 2em;
      grid-column: 1 / -1;
    }

    input[type='range'] {
      width: 100%;
    }
  }
</style>
