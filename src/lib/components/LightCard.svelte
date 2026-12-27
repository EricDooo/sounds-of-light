<script lang="ts">
  import { asking, stopAsking } from '../asking.svelte.ts'
  import type { Light } from '../lights/light.ts'
  import { colourOf } from '../map/colours.ts'
  import { arrangementOf } from '../music/genres.ts'
  import { nameOf } from '../music/instruments.ts'
  import { instrumentOf } from '../song.ts'
  import type { Studio } from '../studio.svelte.ts'

  let { studio }: { studio: Studio } = $props()

  const light = $derived(asking.now?.light)
  const GAP = 14 // pixels
  let card = $state<HTMLElement>()
  let width = $state(0)
  let height = $state(0)

  /** Beside the place where someone asked, on the side with room. */
  const place = $derived.by(() => {
    if (!asking.now) return ''
    const { at, within } = asking.now
    const [x, y] = at
    const right = x + GAP
    const left = right + width < within.right ? right : Math.max(within.left + GAP, x - GAP - width)
    const top = Math.max(within.top + GAP, Math.min(y - 24, within.bottom - height - GAP))
    return `left: ${left}px; top: ${top}px`
  })

  // Anything else that is pressed or scrolled puts the card away.
  $effect(() => {
    const putAway = (event: Event) => {
      if (!card?.contains(event.target as Node)) stopAsking()
    }
    addEventListener('pointerdown', putAway, true)
    addEventListener('scroll', putAway, true)
    return () => {
      removeEventListener('pointerdown', putAway, true)
      removeEventListener('scroll', putAway, true)
    }
  })

  function factsOf(light: Light): [string, string][] {
    const sound = nameOf(instrumentOf(studio.song, light), arrangementOf(studio.song))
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
  }

  const sentence = (text: string) => text[0]!.toUpperCase() + text.slice(1)

  function inDegrees({ latitude, longitude }: Light): string {
    const north = `${Math.abs(latitude).toFixed(2)}° ${latitude < 0 ? 'S' : 'N'}`
    const east = `${Math.abs(longitude).toFixed(2)}° ${longitude < 0 ? 'W' : 'E'}`
    return `${north}, ${east}`
  }
</script>

<svelte:window
  onresize={stopAsking}
  onkeydown={(event) => event.key === 'Escape' && stopAsking()}
/>

{#if light}
  <section
    bind:this={card}
    aria-label={light.name}
    aria-live="polite"
    style={place}
    bind:offsetWidth={width}
    bind:offsetHeight={height}
  >
    <button aria-label="Close" onclick={stopAsking}>×</button>
    <h2><i style:background={colourOf(light)}></i>{light.name}</h2>
    <p>{light.kind === 'airport' ? 'Airport' : 'Lighthouse'}, {light.country}</p>
    <dl>
      {#each factsOf(light) as [name, value] (name)}
        <dt>{name}</dt>
        <dd>{value}</dd>
      {/each}
    </dl>
    {#if light.isGuess}
      <p>The chart only gives the pattern, so the length of each flash is a guess.</p>
    {/if}
  </section>
{/if}

<style>
  section {
    position: fixed;
    z-index: 3;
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
