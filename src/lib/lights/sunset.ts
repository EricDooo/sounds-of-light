const DEGREES = Math.PI / 180
const DAY = 86_400_000
/** The sun has set when it is this far below the horizon, since the air bends its light and it has a width. */
const SUNSET_ANGLE = -0.833

/** When the sun sets at a place on the day of `date`, within a couple of minutes. Null if it doesn't that day. */
export function sunsetAt(longitude: number, latitude: number, date: Date): Date | null {
  const midnight = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  const daysSince2000 = midnight / DAY - 10957
  const noon = daysSince2000 - longitude / 360 // solar noon, still without the unevenness of the year

  const anomaly = (357.5291 + 0.98560028 * noon) * DEGREES
  const centre =
    1.9148 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly) + 0.0003 * Math.sin(3 * anomaly)
  const sunLongitude = anomaly + (centre + 180 + 102.9372) * DEGREES
  const trueNoon = noon + 0.0053 * Math.sin(anomaly) - 0.0069 * Math.sin(2 * sunLongitude)

  const tilt = Math.asin(Math.sin(sunLongitude) * Math.sin(23.44 * DEGREES))
  const height = Math.sin(SUNSET_ANGLE * DEGREES) - Math.sin(latitude * DEGREES) * Math.sin(tilt)
  const angle = Math.acos(height / (Math.cos(latitude * DEGREES) * Math.cos(tilt)))
  if (Number.isNaN(angle)) return null

  const sunset = trueNoon + angle / (2 * Math.PI)
  return new Date((sunset + 10957.5) * DAY)
}
