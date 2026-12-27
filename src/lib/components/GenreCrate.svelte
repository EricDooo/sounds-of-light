<script lang="ts">
  import { LOOKS, styleOf } from '../looks.ts'
  import { GENRE_IDS, genreOf } from '../music/genres.ts'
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
    <label class={LOOKS[id].texture} style={styleOf(LOOKS[id])}>
      <input
        type="radio"
        name="genre"
        value={id}
        checked={chosen === id}
        onchange={() => studio.setGenre(id)}
      />
      <span>{genreOf(id).name}</span>
    </label>
  {/each}
</fieldset>

<style>
  fieldset {
    position: relative; /* so that the sleeves are measured from here */
    display: flex;
    gap: 5px;
    align-items: flex-end;
    min-width: 0;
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

  /* A record sleeve that stands in a crate. The one that plays is pulled up. */
  label {
    position: relative;
    display: grid;
    flex: 1 1 0;
    place-items: center;
    min-width: 0;
    height: 66px;
    padding: 0 4px 4px;
    color: var(--ink);
    background-color: var(--land);
    border-radius: 3px 3px 0 0;
    cursor: pointer;
    transition: height 0.18s ease-out;
  }

  label:hover {
    height: 72px;
  }

  label:has(:checked) {
    height: 86px;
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

  @media (max-width: 1100px) {
    fieldset {
      overflow-x: auto;
      scrollbar-width: none;
    }

    label {
      flex: 1 0 auto;
      min-width: 104px;
      padding-inline: 12px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    label {
      transition: none;
    }
  }
</style>
