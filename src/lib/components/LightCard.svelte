<script lang="ts">
  import type { Light } from '../lights/light.ts'
  import { colourOf } from '../map/colours.ts'
  import { arrangementOf } from '../music/genres.ts'
  import { nameOf } from '../music/instruments.ts'
  import { instrumentOf } from '../song.ts'
  import type { Studio } from '../studio.svelte.ts'

  interface Props {
    studio: Studio
    light: Light
    /** Where the light is on the map, and how big the map is, in pixels. */
    at: [x: number, y: number]
    room: { width: number; height: number }
    onclose: () => void
  }
  let { studio, light, at, room, onclose }: Props = $props()

  const GAP = 14 // pixels
  let width = $state(0)
  let height = $state(0)

  /** Beside the light, on the side with room, and never over the edge of the map. */
  const place = $derived.by(() => {
    const [x, y] = at
    const right = x + GAP
    const left = right + width < room.width ? right : Math.max(GAP, x - GAP - width)
    const top = Math.max(GAP, Math.min(y - 24, room.height - height - GAP))
    return `left: ${left}px; top: ${top}px`
  })

  const sound = $derived(nameOf(instrumentOf(studio.song, light), arrangementOf(studio.song)))
  const facts = $derived.by((): [string, string][] => {
    const plays: [string, string] = ['Plays', sound]
    const position: [string, string] = ['Position', inDegrees(light)]
    // How far a beacon can be seen isn't on any list.
    if (light.kind === 'airport')
      return [['Morse code', light.description.split(', ').at(-1)!], plays, position]
    return [
      ['Pattern', sentence(light.description)],
      ['Colour', sentence(light.colour)],
      ['Seen from', `${Math.round(light.reach)} km away`],
      plays,
      position,
    ]
  })

  const sentence = (text: string) => text[0]!.toUpperCase() + text.slice(1)

  function inDegrees({ latitude, longitude }: Light): string {
    const north = `${Math.abs(latitude).toFixed(2)}° ${latitude < 0 ? 'S' : 'N'}`
    const east = `${Math.abs(longitude).toFixed(2)}° ${longitude < 0 ? 'W' : 'E'}`
    return `${north}, ${east}`
  }
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && onclose()} />

<section
  aria-label={light.name}
  aria-live="polite"
  style={place}
  bind:offsetWidth={width}
  bind:offsetHeight={height}
>
  <button aria-label="Close" onclick={onclose}>×</button>
  <h2><i style:background={colourOf(light)}></i>{light.name}</h2>
  <p>{light.kind === 'airport' ? 'Airport' : 'Lighthouse'}, {light.country}</p>
  <dl>
    {#each facts as [name, value] (name)}
      <dt>{name}</dt>
      <dd>{value}</dd>
    {/each}
  </dl>
  {#if light.isGuess}
    <p>The chart only gives the pattern, so the length of each flash is a guess.</p>
  {/if}
</section>

<style>
  section {
    position: absolute;
    z-index: 1;
    width: 280px;
    max-width: calc(100% - 28px);
    padding: 12px 16px 14px;
    color: var(--ink);
    background: var(--panel);
    border: 1px solid var(--land);
    border-radius: 3px;
    font-size: 16px;
  }

  h2 {
    margin: 0;
    padding-right: 34px;
    font-size: 18px;
    line-height: 1.25;
  }

  i {
    display: inline-block;
    width: 9px;
    height: 9px;
    margin-right: 8px;
    border-radius: 50%;
  }

  p {
    margin: 2px 0 0;
    color: var(--soft);
  }

  dl {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 4px 14px;
    margin: 10px 0 0;
  }

  dt {
    color: var(--soft);
  }

  dd {
    margin: 0;
  }

  dl + p {
    margin-top: 10px;
    font-size: 14.5px;
  }

  button {
    position: absolute;
    top: 4px;
    right: 4px;
    width: 36px;
    min-height: 36px;
    padding: 0;
    background: none;
    font-size: 22px;
  }
</style>
