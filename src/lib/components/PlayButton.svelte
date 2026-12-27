<script lang="ts">
  import type { Studio } from '../studio.svelte.ts'

  let { studio }: { studio: Studio } = $props()
</script>

<button disabled={!studio.isReady} onclick={() => studio.toggle()}>
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {#if studio.isPlaying}
      <path d="M5 5h14v14H5z" />
    {:else}
      <path d="M6 3.5v17L21 12z" />
    {/if}
  </svg>
  <span>{studio.isPlaying ? 'Stop' : 'Play'}</span>
</button>

<style>
  button {
    display: flex;
    gap: 9px;
    align-items: center;
    justify-content: center;
    width: 128px;
    height: 100%;
    min-height: 66px;
    color: var(--on-accent);
    background: var(--accent);
    font-size: 24px;
    font-weight: 600;
  }

  button:hover:not(:disabled) {
    background: color-mix(in srgb, var(--accent) 82%, var(--ink));
  }

  svg {
    width: 26px;
    fill: currentColor;
  }

  @media (max-width: 860px) {
    button {
      flex: none;
      width: 66px;
    }

    span {
      position: absolute;
      overflow: hidden;
      width: 1px;
      height: 1px;
      clip-path: inset(50%);
    }
  }
</style>
