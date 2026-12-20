const TIME = new Intl.DateTimeFormat('en-GB', { timeStyle: 'short' })
const DAY_AND_TIME = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

/** Last sign of life of the tablet, judged by the server's clock. */
export interface Tablet {
  /** ISO date of its last page load, null when it never came. */
  seenAt: string | null
  online: boolean
  /** It has loaded its page since the latest photo arrived. */
  shown: boolean
}

/** What to say about the tablet under the latest photo; null when the server does not know. */
export function tabletStatus(
  tablet: Tablet | undefined,
  now = new Date()
): { text: string; level: 'ok' | 'waiting' | 'lost' } | null {
  if (!tablet) return null
  if (!tablet.seenAt) return { text: 'Tablet never seen', level: 'lost' }
  if (!tablet.online) {
    const seen = new Date(tablet.seenAt)
    const today = seen.toDateString() === now.toDateString()
    const since = (today ? TIME : DAY_AND_TIME).format(seen)
    return { text: `Tablet not seen since ${since}`, level: 'lost' }
  }
  return tablet.shown
    ? { text: 'Shown on the tablet', level: 'ok' }
    : { text: 'Waiting for the tablet', level: 'waiting' }
}
