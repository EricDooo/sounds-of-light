import type { Attachment } from 'svelte/attachments'
import type { Light } from './lights/light.ts'

interface Question {
  light: Light
  /** Where in the window someone asked, in pixels. */
  at: [x: number, y: number]
  /** The part of the window that the answer has to stay in. */
  within: DOMRect
}

class Asking {
  now = $state.raw<Question | null>(null)
}

/** The light that someone wants to know more about. LightCard.svelte has the answer. */
export const asking = new Asking()

export const stopAsking = () => (asking.now = null)

/** For everything that stands for a light on the page: a right click shows what is known about it. */
export function asksAbout(light: Light): Attachment<HTMLElement> {
  return (element) => {
    const ask = (event: MouseEvent) => {
      // These have a useful menu of their own.
      if ((event.target as Element).closest('input, select')) return
      event.preventDefault()
      const within = new DOMRect(0, 0, innerWidth, innerHeight)
      asking.now = { light, at: [event.clientX, event.clientY], within }
    }
    element.addEventListener('contextmenu', ask)
    return () => element.removeEventListener('contextmenu', ask)
  }
}
