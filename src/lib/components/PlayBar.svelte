<script lang="ts">
  import { MOODS, type Mood } from '../music/harmony.ts'
  import { RING, TEMPO, type Mode } from '../song.ts'
  import type { Studio } from '../studio.svelte.ts'

  let { studio }: { studio: Studio } = $props()

  const MODES: { id: Mode; name: string }[] = [
    { id: 'listen', name: 'Listen in' },
    { id: 'choose', name: 'Choose' },
    { id: 'sail', name: 'Sail past' },
  ]
  const song = $derived(studio.song)
</script>

<div class="bar">
  <button class="play" disabled={!studio.isReady} onclick={() => studio.toggle()}>
    {studio.isPlaying ? 'Stop' : 'Play'}
  </button>

  <fieldset>
    <legend>How to listen</legend>
    {#each MODES as { id, name } (id)}
      <label>
        <input
          type="radio"
          name="mode"
          value={id}
          checked={song.mode === id}
          onchange={() => studio.setMode(id)}
        />{name}
      </label>
    {/each}
  </fieldset>

  {#if song.mode !== 'choose'}
    <label class="setting">
      Ring
      <input
        type="range"
        min={RING.smallest}
        max={RING.largest}
        step={RING.step}
        bind:value={song.ring.radius}
      />
      <output>{song.ring.radius} km</output>
    </label>
  {/if}

  <label class="setting">
    Tempo
    <input
      type="range"
      min={TEMPO.slowest}
      max={TEMPO.fastest}
      step={TEMPO.step}
      value={song.beatsPerMinute}
      oninput={(event) => studio.setTempo(event.currentTarget.valueAsNumber)}
    />
    <output>{song.beatsPerMinute} BPM</output>
  </label>

  <label class="setting">
    Fog
    <input
      type="range"
      min="0"
      max="100"
      step="5"
      value={song.fog}
      oninput={(event) => studio.setFog(event.currentTarget.valueAsNumber)}
    />
    <output>{song.fog ? `${song.fog}%` : 'clear'}</output>
  </label>

  <label class="setting">
    Mood
    <select bind:value={song.mood}>
      {#each Object.entries(MOODS) as [id, { name }] (id)}
        <option value={id as Mood}>{name}</option>
      {/each}
    </select>
  </label>

  <label class="setting"><input type="checkbox" bind:checked={song.inTime} />Keep in time</label>
  <label class="setting"><input type="checkbox" bind:checked={song.airports} />Airport beats</label>
</div>

<style>
  .bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 22px;
    align-items: center;
  }

  .play {
    min-width: 104px;
    color: #2a0417;
    background: var(--accent);
    font-size: 18px;
    font-weight: 800;
  }

  .play:hover:not(:disabled) {
    background: #ff86ba;
  }

  fieldset {
    display: flex;
    margin: 0;
    padding: 0;
    border: 0;
  }

  legend {
    position: absolute;
    overflow: hidden;
    width: 1px;
    height: 1px;
    clip-path: inset(50%);
  }

  fieldset label {
    display: grid;
    place-items: center;
    min-height: 44px;
    padding: 0 15px;
    background: var(--button);
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
  }

  fieldset label:first-of-type {
    border-radius: 6px 0 0 6px;
  }

  fieldset label:last-of-type {
    border-radius: 0 6px 6px 0;
  }

  fieldset label:has(:checked) {
    color: var(--deep);
    background: var(--ink);
    font-weight: 700;
  }

  fieldset label:has(:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  fieldset input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  .setting {
    display: flex;
    gap: 9px;
    align-items: center;
    min-height: 44px;
    white-space: nowrap;
  }

  output {
    min-width: 3.9em;
    color: var(--soft);
    font-variant-numeric: tabular-nums;
  }

  @media (max-width: 860px) {
    .bar {
      gap: 0 16px;
    }
  }

  @media (max-width: 520px) {
    .play {
      flex: 1 0 100%;
      margin-bottom: 6px;
    }

    fieldset {
      flex: 1 0 100%;
    }

    fieldset label {
      flex: 1;
      padding: 0 6px;
    }

    .setting input[type='range'] {
      width: 84px;
    }

    output {
      min-width: 3.4em;
    }
  }
</style>
