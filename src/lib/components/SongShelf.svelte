<script lang="ts">
  import { explain } from '../explaining.svelte.ts'
  import type { Studio } from '../studio.svelte.ts'

  let { studio }: { studio: Studio } = $props()

  const MESSAGE_TIME = 2500 // milliseconds
  let message = $state('')
  let timer: ReturnType<typeof setTimeout>

  function say(words: string) {
    message = words
    clearTimeout(timer)
    timer = setTimeout(() => (message = ''), MESSAGE_TIME)
  }

  function save(event: SubmitEvent) {
    event.preventDefault()
    say(studio.save() ? `Saved "${studio.song.title}"` : "This browser doesn't allow saving")
  }

  async function share() {
    const url = new URL(studio.link, location.href).href
    const isPhone = matchMedia('(pointer: coarse)').matches
    if (isPhone && navigator.share) {
      await navigator.share({ title: studio.song.title || 'Sounds of Light', url }).catch(() => {}) // closed without sharing
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      say('Link copied')
    } catch {
      location.hash = studio.link
      say('Copy it from the address bar')
    }
  }

  function download() {
    if (studio.song.mode === 'choose' && !studio.song.picked.length)
      return say('Choose a light first')
    const file = new Blob([studio.midi() as BlobPart], { type: 'audio/midi' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = `${studio.song.title.replace(/[^\p{L}\p{N} -]/gu, '').trim() || 'sounds-of-light'}.mid`
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    say('One track for each light')
  }
</script>

<section aria-label="Your song">
  <form onsubmit={save}>
    <input
      type="text"
      maxlength="60"
      placeholder="Name your song"
      aria-label="Name of the song"
      bind:value={studio.song.title}
    />
    <button {@attach explain('Keeps the song in this browser.')}>Save</button>
    <button type="button" onclick={share} {@attach explain('Makes a link that opens this song.')}>
      Share
    </button>
    <button
      type="button"
      onclick={download}
      {@attach explain('Downloads the song as a MIDI file, to open in a music program.')}
    >
      MIDI
    </button>
  </form>
  <p aria-live="polite">{message}</p>

  {#if studio.saved.length}
    <details>
      <summary>Saved songs ({studio.saved.length})</summary>
      <ul>
        {#each studio.saved as song (song.title)}
          <li>
            <button class="open" onclick={() => studio.openSaved(song)}>{song.title}</button>
            <button aria-label="Delete {song.title}" onclick={() => studio.forget(song)}>
              Delete
            </button>
          </li>
        {/each}
      </ul>
    </details>
  {/if}
</section>

<style>
  form,
  li {
    display: flex;
    gap: 6px;
  }

  form input,
  .open {
    flex: 1;
    min-width: 0;
  }

  form button {
    padding: 0 11px;
  }

  p {
    margin: 6px 0 0;
    color: var(--soft);
    font-size: 15.5px;
  }

  p:empty {
    display: none;
  }

  summary {
    display: list-item;
    padding: 10px 0 6px;
    cursor: pointer;
  }

  ul {
    overflow-y: auto;
    max-height: 190px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    margin-bottom: 5px;
  }

  .open {
    overflow: hidden;
    text-align: left;
    text-overflow: ellipsis;
  }
</style>
