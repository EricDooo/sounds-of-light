<script lang="ts">
  import { explain } from '../explaining.svelte.ts'
  import type { Mode } from '../song.ts'
  import type { Studio } from '../studio.svelte.ts'

  let { studio }: { studio: Studio } = $props()

  const MODES: { id: Mode; name: string; explanation: string }[] = [
    {
      id: 'listen',
      name: 'Listen in',
      explanation: 'Put a ring on a coast and hear the lights inside it.',
    },
    {
      id: 'choose',
      name: 'Choose',
      explanation: 'Pick lights from anywhere in the world, one by one.',
    },
    {
      id: 'sail',
      name: 'Sail past',
      explanation:
        'Draw a route on the sea. A boat follows it and hears each light as it passes. Drag with the right mouse button to move the map.',
    },
  ]
</script>

<fieldset>
  <legend>How to pick the lights</legend>
  {#each MODES as { id, name, explanation } (id)}
    <label {@attach explain(explanation, { onTap: false })}>
      <input
        type="radio"
        name="mode"
        value={id}
        checked={studio.song.mode === id}
        onchange={() => studio.setMode(id)}
      />{name}
    </label>
  {/each}
</fieldset>

<style>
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

  label {
    display: grid;
    flex: 1;
    place-items: center;
    height: 50px;
    color: var(--soft);
    font-size: 18px;
    font-weight: 500;
    cursor: pointer;
  }

  label:hover {
    color: var(--ink);
  }

  label:has(:checked) {
    color: var(--ink);
    background: var(--land);
    font-weight: 600;
  }

  label:has(:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }

  input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }
</style>
