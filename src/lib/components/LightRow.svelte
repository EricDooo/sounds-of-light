<script lang="ts">
  import { slide } from 'svelte/transition'
  import { asksAbout } from '../asking.svelte.ts'
  import { everyFrame } from '../every-frame.ts'
  import { genreOf } from '../genres/index.ts'
  import type { Light } from '../lights/light.ts'
  import { sunsetAt } from '../lights/sunset.ts'
  import { colourOf } from '../map/colours.ts'
  import { arrangementOf } from '../music/arrangement.ts'
  import { instrumentsIn, nameOf, type Instrument } from '../music/instruments.ts'
  import { volumeOf } from '../song.ts'
  import type { Studio } from '../studio.svelte.ts'
  import { drawLane } from './lane.ts'
  import Slider from './Slider.svelte'

  let { light, studio }: { light: Light; studio: Studio } = $props()

  const song = $derived(studio.song)
  const look = $derived(genreOf(song.genre).look)
  const instruments = $derived(instrumentsIn(arrangementOf(song)))
  const instrument = $derived(studio.instrumentOf(light))
  const isMuted = $derived(song.muted.includes(light.id))
  const isChosen = $derived(song.mode === 'choose')
  const sunset = $derived(isChosen && song.atSunset ? sunsetTime(light) : '')
  let isOpen = $state(false)

  let canvas: HTMLCanvasElement
  let width = $state(0)
  let height = $state(0)
  $effect(() => {
    const sharpness = Math.min(2, devicePixelRatio || 1)
    canvas.width = width * sharpness
    canvas.height = height * sharpness
    const context = canvas.getContext('2d')!
    context.scale(sharpness, sharpness)
    const colours = { light: colourOf(light), line: look.land, now: look.accent }
    return everyFrame(() =>
      drawLane(context, { width, height }, light, studio.timingOf(light), studio.time, colours),
    )
  })

  function sunsetTime(light: Light): string {
    const sunset = sunsetAt(light.longitude, light.latitude, new Date())
    if (!sunset) return ''
    const time = sunset.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    return `Sunset at ${time} your time.`
  }
</script>

<li class:muted={isMuted} {@attach asksAbout(light)}>
  <button class="lane" aria-expanded={isOpen} onclick={() => (isOpen = !isOpen)}>
    <canvas bind:this={canvas} bind:clientWidth={width} bind:clientHeight={height}></canvas>
    <b>{light.name}</b>
    <small>{isMuted ? 'Muted' : nameOf(instrument, arrangementOf(song))}</small>
  </button>
  <button
    class="mute"
    aria-label="Mute {light.name}"
    aria-pressed={isMuted}
    onclick={() => studio.toggleMute(light)}
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path class="speaker" d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" />
      <path
        d={isMuted
          ? 'M16 9.5l5 5M21 9.5l-5 5'
          : 'M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11'}
      />
    </svg>
  </button>

  {#if isOpen}
    <div class="details" transition:slide={{ duration: 120 }}>
      <p>
        {light.country}, {light.description}{light.isGuess ? ' (lengths are a guess)' : ''}. {sunset}
      </p>
      <select
        aria-label="Sound of {light.name}"
        value={instrument}
        onchange={(event) => studio.setInstrument(light, event.currentTarget.value as Instrument)}
      >
        <optgroup label="Tunes">
          {#each instruments.tunes as [id, name] (id)}
            <option value={id}>{name}</option>
          {/each}
        </optgroup>
        <optgroup label="Drums">
          {#each instruments.drums as [id, name] (id)}
            <option value={id}>{name}</option>
          {/each}
        </optgroup>
      </select>
      {#if isChosen}
        <button aria-label="Take {light.name} out" onclick={() => studio.pick(light.id)}>
          Remove
        </button>
      {/if}
      <div class="volume">
        <Slider
          name="Volume"
          fullName="Volume of {light.name}"
          explanation="How loud this light is."
          min={0}
          max={100}
          step={5}
          value={volumeOf(song, light)}
          onchange={(volume) => studio.setVolume(light, volume)}
        />
      </div>
    </div>
  {/if}
</li>

<style>
  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 46px;
  }

  .lane {
    position: relative;
    display: flex;
    gap: 10px;
    align-items: flex-start;
    width: 100%;
    height: 46px;
    padding: 4px 6px 0 18px;
    background: transparent;
    border-radius: 0;
    text-align: left;
  }

  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  .muted canvas {
    opacity: 0.3;
  }

  /* The names are in front of the line where the flashes are heard. */
  b,
  small {
    position: relative;
    overflow: hidden;
    line-height: 1.3;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-shadow:
      0 0 3px var(--panel),
      0 0 3px var(--panel),
      0 0 6px var(--panel);
  }

  b {
    flex: 1;
    font-weight: 600;
  }

  small {
    flex: none;
    color: var(--soft);
    font-size: 15px;
  }

  .mute {
    display: grid;
    place-items: center;
    padding: 0;
    color: var(--soft);
    background: transparent;
    border-radius: 0;
  }

  .mute:hover {
    color: var(--ink);
  }

  .muted .mute {
    color: var(--accent);
  }

  svg {
    width: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
  }

  .speaker {
    fill: currentColor;
    stroke-linejoin: round;
  }

  .muted b {
    color: var(--soft);
  }

  .details {
    display: flex;
    grid-column: 1 / -1;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    padding: 6px 18px 8px;
    background: var(--sea);
  }

  p {
    flex: 1 0 100%;
    margin: 0;
    color: var(--soft);
    font-size: 15.5px;
  }

  .details select {
    flex: 1 1 120px;
    min-width: 0;
  }

  .volume {
    --columns: auto minmax(0, 1fr) auto;
    flex: 1 0 100%;
  }
</style>
