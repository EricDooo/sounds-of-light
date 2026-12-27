<script lang="ts">
  import { explaining, stopExplaining } from '../explaining.svelte.ts'

  const GAP = 8 // pixels
  let width = $state(0)
  let height = $state(0)

  /** Above the thing it explains, or below if there is no room, and never over the edge of the window. */
  const place = $derived.by(() => {
    if (!explaining.now) return ''
    const { left, right, top, bottom } = explaining.now.about.getBoundingClientRect()
    const x = Math.min(innerWidth - width - GAP, Math.max(GAP, (left + right - width) / 2))
    const above = top - height - GAP
    return `left: ${x}px; top: ${above > GAP ? above : bottom + GAP}px`
  })

  // What it points at moves away when a list scrolls. Lists don't tell the window, so this listens on the way down.
  $effect(() => {
    addEventListener('scroll', stopExplaining, true)
    addEventListener('pointerdown', stopExplaining, true)
    return () => {
      removeEventListener('scroll', stopExplaining, true)
      removeEventListener('pointerdown', stopExplaining, true)
    }
  })
</script>

<svelte:window
  onresize={stopExplaining}
  onkeydown={(event) => event.key === 'Escape' && stopExplaining()}
/>

{#if explaining.now}
  <!-- Screen readers get the text from the control itself. -->
  <p aria-hidden="true" style={place} bind:offsetWidth={width} bind:offsetHeight={height}>
    {explaining.now.text}
  </p>
{/if}

<style>
  p {
    position: fixed;
    z-index: 3;
    width: max-content;
    max-width: min(280px, calc(100vw - 16px));
    margin: 0;
    padding: 8px 12px 9px;
    color: var(--panel);
    background: var(--ink);
    border-radius: 3px;
    font-size: 16px;
    font-weight: 500;
    pointer-events: none;
  }
</style>
