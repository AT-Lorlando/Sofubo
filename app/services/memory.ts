const MINUTE = 60_000

/** A past photo is shown during the first 5 minutes (one page load) of every half hour. */
const CYCLE = 30 * MINUTE
const MEMORY = 5 * MINUTE

/** A new photo stays alone on the tablet during this time. */
const FRESH = 2 * 60 * MINUTE

/**
 * What the tablet shows at `now`: the latest photo, and from time to time a past one, each in its
 * turn. `photos` comes with the most recent first. `displayed` is the last new photo the tablet has
 * shown: after a long absence, the one it has missed comes before any memory.
 */
export function photoToShow<T extends { name: string; takenAt: Date }>(
  photos: T[],
  now: Date,
  displayed: string | null
): { photo: T; memory: boolean } | null {
  const [latest, ...past] = photos
  if (!latest) return null

  const time = now.getTime()
  const fresh = time - latest.takenAt.getTime() < FRESH
  const missed = displayed !== latest.name
  if (fresh || missed || !past.length || time % CYCLE >= MEMORY) {
    return { photo: latest, memory: false }
  }
  return { photo: past[Math.floor(time / CYCLE) % past.length], memory: true }
}
