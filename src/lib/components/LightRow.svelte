<script lang="ts">
  import { everyFrame } from '../every-frame.ts'
  import { coastOf } from '../lights/coasts.ts'
  import type { Light } from '../lights/light.ts'
  import { phaseAt } from '../lights/pattern.ts'
  import { sunsetAt } from '../lights/sunset.ts'
  import { colourOf } from '../map/colours.ts'
  import { patternOf } from '../music/composer.ts'
  import { INSTRUMENTS, type Instrument } from '../music/instruments.ts'
  import { instrumentOf, volumeOf } from '../song.ts'
  import type { Studio } from '../studio.svelte.ts'

  let { light, studio }: { light: Light; studio: Studio } = $props()

  const song = $derived(studio.song)
  const pattern = $derived(patternOf(light, song.inTime))
  const isMuted = $derived(song.muted.includes(light.id))
  const isChosen = $derived(song.mode === 'choose')
  const sunset = $derived(isChosen && song.atSunset ? sunsetTime(light) : '')

  let playhead: HTMLElement
  $effect(() =>
    everyFrame(() => {
      const phase = phaseAt(pattern, light.offset, studio.time)
      playhead.style.transform = `translateX(${(phase / pattern.length) * 100}%)`
    }),
  )

  function sunsetTime(light: Light): string {
    const sunset = sunsetAt(light.longitude, light.latitude, new Date())
    if (!sunset) return ''
    const { timeZone } = coastOf(light)
    return sunset.toLocaleTimeString([], { timeZone, hour: 'numeric', minute: '2-digit' })
  }

  const percent = (seconds: number) => `${(seconds / pattern.length) * 100}%`
</script>

<li class:muted={isMuted} style:--glow={colourOf(light)}>
  <div class="name">
    <b title={light.name}>{light.name}</b>
    <small title={light.isGuess ? 'The lengths of the flashes are a guess' : ''}>
      {light.description}{sunset && `, sunset ${sunset}`}
    </small>
  </div>
  <select
    aria-label="Sound of {light.name}"
    value={instrumentOf(song, light)}
    onchange={(event) => studio.setInstrument(light, event.currentTarget.value as Instrument)}
  >
    {#each Object.entries(INSTRUMENTS) as [id, { name }] (id)}
      <option value={id}>{name}</option>
    {/each}
  </select>

  <div class="strip">
    {#each pattern.flashes as { start, duration } (start)}
      <i style:left={percent(start)} style:width={percent(duration)}></i>
    {/each}
    <span bind:this={playhead}></span>
  </div>

  <div class="mixer">
    <input
      type="range"
      min="0"
      max="100"
      step="5"
      aria-label="Volume of {light.name}"
      value={volumeOf(song, light)}
      oninput={(event) => studio.setVolume(light, event.currentTarget.valueAsNumber)}
    />
    <button aria-pressed={isMuted} onclick={() => studio.toggleMute(light)}>
      {isMuted ? 'Unmute' : 'Mute'}
    </button>
    {#if isChosen}
      <button aria-label="Take {light.name} out" onclick={() => studio.pick(light.id)}>
        Remove
      </button>
    {/if}
  </div>
</li>

<style>
  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 7px 10px;
    align-items: center;
    padding: 11px 0 9px;
    border-top: 1px solid var(--rule);
  }

  .muted .name,
  .muted .strip {
    opacity: 0.4;
  }

  b,
  small {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    color: var(--soft);
    font-size: 14px;
  }

  .strip {
    position: relative;
    overflow: hidden;
    grid-column: 1 / -1;
    height: 12px;
    background: var(--sea);
  }

  i,
  .strip span {
    position: absolute;
    top: 0;
    bottom: 0;
  }

  i {
    min-width: 3px;
    background: var(--glow);
    box-shadow: inset 1px 0 var(--sea); /* keeps flashes that touch apart */
  }

  .strip span {
    left: 0;
    width: 100%;
    border-left: 2px solid var(--accent);
  }

  .mixer {
    display: flex;
    grid-column: 1 / -1;
    gap: 8px;
    align-items: center;
  }

  .mixer input {
    flex: 1;
    min-width: 0;
    height: 36px;
  }

  .mixer button {
    min-height: 36px;
    padding: 0 11px;
    font-size: 15px;
  }
</style>
