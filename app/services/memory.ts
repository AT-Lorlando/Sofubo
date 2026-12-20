const MINUTE = 60_000

/** A past photo is shown during the first 5 minutes (one page load) of every half hour. */
const CYCLE = 30 * MINUTE
const MEMORY = 5 * MINUTE

/** A new photo stays alone on the tablet during this time. */
const FRESH = 2 * 60 * MINUTE

/**
 * What the tablet shows at `now`: the latest photo, and from time to time a past one, each in its
 * turn. `photos` comes with the most recent first.
 */
export function photoToShow<T extends { takenAt: Date }>(
  photos: T[],
  now: Date
): { photo: T; memory: boolean } | null {
  const [latest, ...past] = photos
  if (!latest) return null

  const time = now.getTime()
  const fresh = time - latest.takenAt.getTime() < FRESH
  if (fresh || !past.length || time % CYCLE >= MEMORY) return { photo: latest, memory: false }
  return { photo: past[Math.floor(time / CYCLE) % past.length], memory: true }
}
