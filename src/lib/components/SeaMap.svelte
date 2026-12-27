<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { everyFrame } from '../every-frame.ts'
  import type { Place } from '../geography.ts'
  import type { Light } from '../lights/light.ts'
  import { lightsIn, placeOf } from '../lights/world.ts'
  import { paintGround } from '../map/ground.ts'
  import { LightPainter } from '../map/light-painter.ts'
  import { View } from '../map/view.ts'
  import { LOOKS } from '../looks.ts'
  import type { Studio } from '../studio.svelte.ts'
  import LightCard from './LightCard.svelte'

  let { studio, onfull }: { studio: Studio; onfull: () => void } = $props()

  const TAP = 7 // pixels: a shorter drag is a tap
  const NEAR_MOUSE = 16
  const NEAR_FINGER = 24
  const LEFT_BUTTON = 0 // also what a finger counts as
  const MIDDLE_BUTTON = 1
  const RIGHT_BUTTON = 2
  const ROUTE_STEP = 6 // pixels between the points of a drawn route
  /** Seen from far away, the lights would be on top of each other, so only the strongest ones are shown. */
  const MOST_SHOWN = 800
  const MOST_BEACONS_SHOWN = 300

  type Drag =
    | { kind: 'map'; last: [number, number] }
    | { kind: 'ring'; grip: [number, number] }
    | { kind: 'route'; route: Place[] }
    | { kind: 'pinch'; distance: number; middle: [number, number] }

  let frame: HTMLElement
  let ground: HTMLCanvasElement
  let sky: HTMLCanvasElement

  const look = $derived(LOOKS[studio.song.genre])
  const view = new View()
  /** Once someone has moved the map, it stays where it is when the window changes size. */
  let hasMoved = false
  let pixelRatio = 1
  let isGroundReady = false

  const fingers = new Map<number, [number, number]>()
  let drag: Drag | null = null
  let isMovingMap = $state(false)
  let pressedAt: [number, number] = [0, 0]
  let pointedAt = $state.raw<Light | null>(null)
  /** The light that someone wants to know more about, and where it is on the map. */
  let asked = $state.raw<{ light: Light; at: [number, number] } | null>(null)
  let room = $state.raw({ width: 0, height: 0 })

  const visibleLights = $derived.by(() => {
    if (!studio.isReady) return []
    const inView = lightsIn(studio.shown)
    const lighthouses = inView.filter((light) => light.kind === 'lighthouse').slice(0, MOST_SHOWN)
    const beacons = inView.filter((light) => light.kind === 'airport').slice(0, MOST_BEACONS_SHOWN)
    return studio.song.airports ? [...lighthouses, ...beacons] : lighthouses
  })
  const visibleIds = $derived(new Set(visibleLights.map((light) => light.id)))
  const cursor = $derived.by(() => {
    if (isMovingMap) return 'grabbing'
    if (studio.song.mode === 'sail') return 'crosshair'
    return pointedAt && studio.song.mode === 'choose' ? 'pointer' : 'grab'
  })

  onMount(() => {
    const painter = new LightPainter()
    const context = sky.getContext('2d')!
    const sizes = new ResizeObserver(resize)
    sizes.observe(frame)
    void document.fonts.ready.then(() => (isGroundReady = false)) // paints the names again in the right font

    const stop = everyFrame((now) => {
      if (!isGroundReady) paintGroundAgain()
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      painter.paint(context, view, currentScene(), now)
    })
    return () => {
      stop()
      sizes.disconnect()
    }
  })

  $effect(() => {
    void studio.isReady // whenever there is land to paint, or somewhere to go
    void studio.destination
    untrack(goToDestination)
  })

  $effect(() => {
    void look
    isGroundReady = false
  })

  function currentScene() {
    const { song, time, entrances, ear } = studio
    const heard = studio.hear()
    const waiting = heard.filter(
      ({ light }) => studio.isPlaying && (entrances.get(light.id) ?? 0) > time,
    )
    // Weak lights that play are shown from any distance.
    const hidden = heard.map((voice) => voice.light).filter((light) => !visibleIds.has(light.id))
    const drawn = drag?.kind === 'route' ? drag.route : song.route
    return {
      lights: [...visibleLights, ...hidden],
      playing: new Set(heard.filter((voice) => voice.loudness > 0).map((voice) => voice.light.id)),
      waiting: new Set(waiting.map((voice) => voice.light.id)),
      time,
      timing: studio.timing,
      fog: song.fog / 100,
      ring: song.mode === 'choose' ? null : { place: ear, radius: song.ring.radius },
      route: song.mode === 'sail' ? drawn : null,
      boat: studio.boat,
      pointedAt,
      look,
      beat: studio.beat,
    }
  }

  function resize() {
    const { width, height } = frame.getBoundingClientRect()
    pixelRatio = Math.min(2, devicePixelRatio || 1)
    view.width = width
    view.height = height
    room = { width, height }
    asked = null
    for (const canvas of [ground, sky]) {
      canvas.width = width * pixelRatio
      canvas.height = height * pixelRatio
    }
    if (!hasMoved) goToDestination()
    // Painting now instead of in the next frame keeps the map from flickering.
    paintGroundAgain()
  }

  function goToDestination() {
    asked = null
    const isNarrow = view.width < 600
    view.fit(studio.destination, { top: isNarrow ? 84 : 24, bottom: isNarrow ? 8 : 24, side: 10 })
    studio.shown = view.bounds // right away, since nothing is painted while the page is in the background
    hasMoved = false
    isGroundReady = false
  }

  function paintGroundAgain() {
    paintGround(ground.getContext('2d')!, view, pixelRatio, look)
    studio.shown = view.bounds
    isGroundReady = true
  }

  export function zoom(factor: number, x?: number, y?: number) {
    view.zoom(factor, x, y)
    asked = null
    hasMoved = true
    isGroundReady = false
  }

  // Mouse and fingers

  function pointOf(event: MouseEvent): [number, number] {
    const { left, top } = sky.getBoundingClientRect()
    return [event.clientX - left, event.clientY - top]
  }

  function lightNear([x, y]: [number, number], within: number): Light | null {
    let nearest: Light | null = null
    let closest = within
    for (const light of [...visibleLights, ...studio.listed]) {
      const [lightX, lightY] = view.toScreen([light.longitude, light.latitude])
      const distance = Math.hypot(lightX - x, lightY - y)
      if (distance < closest) [nearest, closest] = [light, distance]
    }
    return nearest
  }

  function press(event: PointerEvent) {
    sky.setPointerCapture(event.pointerId)
    asked = null
    const point = pointOf(event)
    fingers.set(event.pointerId, point)
    if (fingers.size === 2) drag = { kind: 'pinch', ...pinchOf() }
    else {
      pressedAt = point
      // The other mouse buttons always move the map, whatever the left one does.
      drag = event.button === LEFT_BUTTON ? dragFrom(point) : { kind: 'map', last: point }
    }
    isMovingMap = drag.kind === 'map'
  }

  function dragFrom([x, y]: [number, number]): Drag {
    const { mode, ring } = studio.song
    if (mode === 'sail') return { kind: 'route', route: [view.toPlace(x, y)] }
    if (mode === 'listen') {
      const [ringX, ringY] = view.toScreen(ring.place)
      if (Math.hypot(x - ringX, y - ringY) < Math.max(26, ringSize()))
        return { kind: 'ring', grip: [x - ringX, y - ringY] }
    }
    return { kind: 'map', last: [x, y] }
  }

  /** From the middle to the edge, in pixels. */
  function ringSize(): number {
    const { place, radius } = studio.song.ring
    return radius * view.pixelsPerKm(place[1])
  }

  function movePointer(event: PointerEvent) {
    const point = pointOf(event)
    if (!fingers.has(event.pointerId)) {
      pointedAt = lightNear(point, NEAR_MOUSE)
      return
    }
    fingers.set(event.pointerId, point)
    if (!drag) return

    const [x, y] = point
    if (drag.kind === 'pinch') pinch(drag)
    else if (drag.kind === 'ring') {
      studio.song.ring.place = view.toPlace(x - drag.grip[0], y - drag.grip[1])
    } else if (drag.kind === 'route') {
      const [lastX, lastY] = view.toScreen(drag.route.at(-1)!)
      if (Math.hypot(x - lastX, y - lastY) > ROUTE_STEP) drag.route.push(view.toPlace(x, y))
    } else {
      view.move(x - drag.last[0], y - drag.last[1])
      drag.last = point
      hasMoved = true
      isGroundReady = false
    }
  }

  /** Two fingers zoom the map and move it along. */
  function pinch(drag: Drag & { kind: 'pinch' }) {
    if (fingers.size < 2) return
    const { distance, middle } = pinchOf()
    view.move(middle[0] - drag.middle[0], middle[1] - drag.middle[1])
    zoom(distance / drag.distance, ...middle)
    Object.assign(drag, { distance, middle })
  }

  function pinchOf(): { distance: number; middle: [number, number] } {
    const [a, b] = [...fingers.values()] as [[number, number], [number, number]]
    return {
      distance: Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])),
      middle: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    }
  }

  function release(event: PointerEvent) {
    const [x, y] = pointOf(event)
    const isTap = Math.hypot(x - pressedAt[0], y - pressedAt[1]) < TAP
    if (event.type === 'pointerup' && drag?.kind !== 'pinch') {
      if (isTap && event.button === LEFT_BUTTON) tap(x, y)
      else if (isTap && event.button === RIGHT_BUTTON) ask(x, y)
      else if (drag?.kind === 'route' && drag.route.length > 1) studio.setRoute(drag.route)
    }
    fingers.delete(event.pointerId)
    if (fingers.size) return
    drag = null
    isMovingMap = false
  }

  /** Otherwise the middle button starts scrolling the page. */
  function pressMouse(event: MouseEvent) {
    if (event.button === MIDDLE_BUTTON) event.preventDefault()
  }

  function ask(x: number, y: number) {
    const light = lightNear([x, y], NEAR_MOUSE)
    if (light) asked = { light, at: view.toScreen(placeOf(light)) }
  }

  function tap(x: number, y: number) {
    if (studio.song.mode === 'listen') {
      // A finger can't put a tiny ring exactly on a light, so it jumps there.
      const light = ringSize() < NEAR_FINGER ? lightNear([x, y], NEAR_FINGER) : null
      studio.song.ring.place = light ? placeOf(light) : view.toPlace(x, y)
    }
    if (studio.song.mode === 'choose') {
      const light = lightNear([x, y], NEAR_FINGER)
      if (light && !studio.pick(light.id)) onfull()
    }
  }

  function turnWheel(event: WheelEvent) {
    event.preventDefault()
    zoom(Math.exp(-event.deltaY * 0.0015), ...pointOf(event))
  }

  const ARROWS: Record<string, Place> = {
    ArrowLeft: [-0.12, 0],
    ArrowRight: [0.12, 0],
    ArrowUp: [0, 0.07],
    ArrowDown: [0, -0.07],
  }

  function pressKey(event: KeyboardEvent) {
    const step = ARROWS[event.key]
    if (!step || studio.song.mode !== 'listen') return
    event.preventDefault()
    const { place, radius } = studio.song.ring
    const pace = Math.min(1, radius / 60)
    studio.song.ring.place = [place[0] + step[0] * pace, place[1] + step[1] * pace]
  }
</script>

<div class="map" bind:this={frame}>
  <canvas bind:this={ground}></canvas>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_interactive_element_to_noninteractive_role -->
  <canvas
    class="sky"
    bind:this={sky}
    style:cursor
    tabindex="0"
    role="application"
    aria-label="Map of the lights. The arrow keys move the listening ring."
    onpointerdown={press}
    onpointermove={movePointer}
    onpointerup={release}
    onpointercancel={release}
    onmousedown={pressMouse}
    oncontextmenu={(event) => event.preventDefault()}
    onpointerleave={() => (pointedAt = null)}
    onwheel={turnWheel}
    onkeydown={pressKey}
  ></canvas>
  {#if asked}
    <LightCard {studio} {...asked} {room} onclose={() => (asked = null)} />
  {/if}
</div>

<style>
  .map {
    position: absolute;
    inset: 0;
    overflow: hidden;
  }

  canvas {
    position: absolute;
    inset: 0;
    display: block;
    width: 100%;
    height: 100%;
  }

  .sky {
    touch-action: none;
  }

  .sky:focus-visible {
    outline-offset: -3px;
  }
</style>
