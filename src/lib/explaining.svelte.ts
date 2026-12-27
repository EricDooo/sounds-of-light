import type { Attachment } from 'svelte/attachments'

const WAIT = 350 // milliseconds, so that nothing pops up while the mouse only passes by
const WAIT_FOR_NEXT = 300
const READING_TIME = 6000

/** The explanation that is on the page right now, and what it is about. Explanation.svelte shows it. */
export const explaining = $state<{ now: { text: string; about: HTMLElement } | null }>({
  now: null,
})

let timer: ReturnType<typeof setTimeout> | undefined
let hiddenAt = -Infinity

export function stopExplaining() {
  clearTimeout(timer)
  if (explaining.now) hiddenAt = performance.now()
  explaining.now = null
}

/**
 * Explains something on the page when the mouse rests on it or the keyboard gets to it. There is no mouse on a
 * phone, so there it shows after a tap, unless `onTap` is off.
 */
export function explain(text: string, { onTap = true } = {}): Attachment<HTMLElement> {
  return (element) => {
    let isPressed = false
    const show = () => {
      clearTimeout(timer)
      explaining.now = { text, about: element }
    }
    const listeners = {
      pointerenter({ pointerType }: PointerEvent) {
        if (pointerType !== 'mouse') return
        clearTimeout(timer)
        const isNext = performance.now() - hiddenAt < WAIT_FOR_NEXT
        timer = setTimeout(show, isNext ? 0 : WAIT)
      },
      pointerleave({ pointerType }: PointerEvent) {
        if (pointerType === 'mouse') stopExplaining()
      },
      pointerdown() {
        stopExplaining()
        isPressed = true // the focus that follows doesn't come from the keyboard
        setTimeout(() => (isPressed = false))
      },
      pointerup({ pointerType, target }: PointerEvent) {
        const isSetting = (target as Element).matches('[type="range"], [type="number"]')
        if (pointerType === 'mouse' || !onTap || isSetting) return
        show()
        timer = setTimeout(stopExplaining, READING_TIME)
      },
      focusin({ target }: FocusEvent) {
        // After a tap the focus comes late. Sliders don't show it then, but a number being typed does.
        if (!isPressed && (target as Element).matches(':focus-visible')) show()
      },
      focusout: stopExplaining,
    }
    const entries = Object.entries(listeners) as [string, EventListener][]
    for (const [name, listener] of entries) element.addEventListener(name, listener)

    const control = element.matches('button') ? element : element.querySelector('input, select')
    control?.setAttribute('aria-description', text)

    return () => {
      for (const [name, listener] of entries) element.removeEventListener(name, listener)
      if (explaining.now?.about === element) stopExplaining()
    }
  }
}
