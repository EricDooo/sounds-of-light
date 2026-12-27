/** Calls `paint` before every new picture of the screen. Returns a function that stops it. */
export function everyFrame(paint: (now: number) => void): () => void {
  let request = requestAnimationFrame(function next(now) {
    request = requestAnimationFrame(next)
    paint(now)
  })
  return () => cancelAnimationFrame(request)
}
