<script lang="ts">
  import { GENRE_IDS, genreOf } from '../genres/index.ts'
  import { styleOf } from '../looks.ts'
  import type { Studio } from '../studio.svelte.ts'

  let { studio }: { studio: Studio } = $props()

  /** The moods of the first version are all ambient. */
  const chosen = $derived(GENRE_IDS.includes(studio.song.genre) ? studio.song.genre : 'ambient')

  /** In a narrow window the row scrolls, and the one that plays may be out of sight. */
  let crate: HTMLElement
  let width = $state(0)
  $effect(() => {
    const sleeve = crate.querySelector<HTMLElement>(`[value=${chosen}]`)!.parentElement!
    crate.scrollLeft = sleeve.offsetLeft - (width - sleeve.offsetWidth) / 2
  })
</script>

<fieldset bind:this={crate} bind:clientWidth={width}>
  <legend>Genre</legend>
  {#each GENRE_IDS as id (id)}
    <label class={genreOf(id).look.texture} style={styleOf(genreOf(id).look)}>
      <input
        type="radio"
        name="genre"
        value={id}
        checked={chosen === id}
        onclick={() => studio.setGenre(id)}
      />
      <span>{genreOf(id).name}</span>
    </label>
  {/each}
</fieldset>

<style>
  fieldset {
    position: relative; /* so that the sleeves are measured from here */
    display: grid;
    grid-template-rows: repeat(2, 50px);
    grid-auto-columns: minmax(102px, 1fr);
    grid-auto-flow: column;
    gap: 5px;
    overflow-x: auto;
    min-width: 0;
    scrollbar-width: none;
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

  /* A record sleeve. The one that plays has the colours of a lit lamp. */
  label {
    position: relative;
    display: grid;
    place-items: center;
    min-width: 0;
    padding: 0 6px;
    color: var(--ink);
    background-color: var(--land);
    border-radius: 3px;
    cursor: pointer;
  }

  label:hover {
    box-shadow: inset 0 0 0 2px var(--shore);
  }

  label:has(:checked) {
    color: var(--on-accent);
    background: var(--accent);
  }

  label:has(:focus-visible) {
    outline: 3px solid var(--ink);
    outline-offset: -3px;
  }

  input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  span {
    font-family: var(--lettering);
    font-size: var(--label-size);
    line-height: 1.05;
    text-align: center;
  }

  /* The same textures as on the map */
  .bricks:not(:has(:checked)) {
    background-image:
      linear-gradient(var(--grain) 1.4px, transparent 0),
      linear-gradient(90deg, var(--grain) 1.4px, transparent 0),
      linear-gradient(90deg, var(--grain) 1.4px, transparent 0);
    background-position:
      0 0,
      6px 0,
      20px 10px;
    background-repeat: repeat, repeat, repeat;
    background-size:
      28px 10px,
      28px 20px,
      28px 20px;
  }

  .dots:not(:has(:checked)) {
    background-image: radial-gradient(circle, var(--grain) 2px, transparent 2.4px);
    background-size: 9px 9px;
  }

  .hatching:not(:has(:checked)) {
    background-image: repeating-linear-gradient(135deg, var(--grain) 0 2px, transparent 2px 7px);
  }

  .grid:not(:has(:checked)) {
    background-image:
      linear-gradient(var(--grain) 1px, transparent 0),
      linear-gradient(90deg, var(--grain) 1px, transparent 0);
    background-size: 17px 17px;
  }

  .scratches:not(:has(:checked)) {
    background-image: repeating-linear-gradient(
      90deg,
      var(--grain) 0 1px,
      transparent 1px 3px,
      var(--grain) 3px 4px,
      transparent 4px 9px
    );
  }

  .bars:not(:has(:checked)) {
    background-image: linear-gradient(
      90deg,
      var(--grain) 3px,
      transparent 0 8px,
      var(--grain) 0 17px,
      transparent 0 26px,
      var(--grain) 0 31px,
      transparent 0
    );
    background-size: 40px 40px;
  }

  .stripes:not(:has(:checked)) {
    background-image: repeating-linear-gradient(135deg, var(--grain) 0 8px, transparent 8px 22px);
  }

  .zigzag:not(:has(:checked)) {
    background-image:
      linear-gradient(135deg, var(--grain) 25%, transparent 25%),
      linear-gradient(225deg, var(--grain) 25%, transparent 25%);
    background-size: 14px 14px;
  }

  .shards:not(:has(:checked)) {
    background-image:
      linear-gradient(60deg, var(--grain) 25%, transparent 25.5%),
      linear-gradient(-60deg, var(--grain) 25%, transparent 25.5%);
    background-size: 36px 31px;
  }

  .checks:not(:has(:checked)) {
    --half: color-mix(in srgb, var(--grain) 50%, transparent);
    background-image:
      linear-gradient(90deg, var(--half) 50%, transparent 0),
      linear-gradient(var(--half) 50%, transparent 0);
    background-size: 16px 16px;
  }

  .staves:not(:has(:checked)) {
    background-image: repeating-linear-gradient(var(--grain) 0 1px, transparent 1px 6px);
    background-position: 0 12px;
    background-repeat: no-repeat;
    background-size: 100% 25px;
  }

  .waves:not(:has(:checked)) {
    background-image: radial-gradient(
      circle at 50% 0,
      transparent 6px,
      var(--grain) 6.5px 7.5px,
      transparent 8px
    );
    background-size: 14px 9px;
  }
</style>
