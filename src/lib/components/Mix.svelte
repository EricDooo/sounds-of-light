<script lang="ts">
  import { explain } from '../explaining.svelte.ts'
  import { BEAT_GROUPS, beatOf } from '../genres/beats.ts'
  import { arrangementOf, hasBand } from '../music/arrangement.ts'
  import { TEMPO, type Song } from '../song.ts'
  import type { Studio } from '../studio.svelte.ts'
  import Slider from './Slider.svelte'

  let { studio }: { studio: Studio } = $props()

  const song = $derived(studio.song)

  const aboutBeat = $derived(
    song.beat
      ? beatOf(song.beat).about
      : 'The beat of the backing track. Choose another one, and it plays under any genre.',
  )

  /** Some settings do nothing in real time. */
  const unlessReal = (explanation: string) =>
    song.realTime ? `${explanation} Real time switches it off.` : explanation
</script>

<div>
  <button
    aria-pressed={song.realTime}
    onclick={() => studio.setRealTime(!song.realTime)}
    {@attach explain(
      'Plays every light at its true speed, just as it flashes at sea. The backing track stops and nothing is moved onto the beat.',
    )}
  >
    Real time
  </button>

  <Slider
    name="Tempo"
    explanation={unlessReal('How fast the music plays, in beats a minute.')}
    disabled={song.realTime}
    min={TEMPO.slowest}
    max={TEMPO.fastest}
    value={song.beatsPerMinute}
    onchange={(tempo) => studio.setTempo(tempo)}
  />

  {#if hasBand(arrangementOf(song))}
    <Slider
      name="Backing track"
      fullName="How loud the backing track is"
      explanation={unlessReal('How loud it is. At 0 you hear only the lights.')}
      disabled={song.realTime}
      min={0}
      max={100}
      step={5}
      value={song.band}
      onchange={(band) => (song.band = band)}
    />
  {/if}

  <Slider
    name="Fog"
    explanation="Makes everything sound far away, dull and full of echo."
    min={0}
    max={100}
    step={5}
    value={song.fog}
    onchange={(fog) => studio.setFog(fog)}
  />

  <span role="group" aria-label="Beat">
    <label
      class:off={song.realTime}
      {@attach explain(
        unlessReal('Moves every flash onto the beat. Without it, each light keeps its own rhythm.'),
      )}
    >
      <input type="checkbox" disabled={song.realTime} bind:checked={song.inTime} />On the beat
    </label>
    <label class:off={song.realTime} {@attach explain(unlessReal(aboutBeat), { onTap: false })}>
      <select
        aria-label="Kind of beat"
        disabled={song.realTime}
        value={song.beat}
        onchange={(event) => studio.setBeat(event.currentTarget.value as Song['beat'])}
      >
        <option value="">Usual beat</option>
        {#each Object.entries(BEAT_GROUPS) as [style, beats] (style)}
          <optgroup label={style}>
            {#each Object.entries(beats) as [id, { name }] (id)}
              <option value={id}>{name}</option>
            {/each}
          </optgroup>
        {/each}
      </select>
    </label>
  </span>
  <label
    {@attach explain(
      'Adds the beacons of airports. They send their name in Morse code, which plays as drums.',
    )}
  >
    <input type="checkbox" bind:checked={song.airports} />Airports
  </label>
</div>

<style>
  div {
    --columns: auto 50px auto;
    display: flex;
    flex-wrap: wrap;
    gap: 0 12px;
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

  /* The beat stays next to its switch when the line is full. */
  span {
    display: flex;
    gap: 12px;
  }

  .off {
    opacity: 0.4;
  }

  button[aria-pressed='true'],
  button[aria-pressed='true']:hover {
    color: var(--on-accent);
    background: var(--accent);
  }

  @media (max-width: 520px) {
    div {
      --columns: 5.8em minmax(0, 1fr) 3em;
      display: grid;
      grid-template-columns: 1fr 1fr;
    }

    button,
    span,
    div > :global(div) {
      grid-column: 1 / -1;
    }

    span {
      justify-content: space-between;
    }

    button {
      margin-bottom: 6px;
    }
  }
</style>
