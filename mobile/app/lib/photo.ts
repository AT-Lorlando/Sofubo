/** Same limit as the backend: a heavier photo is stopped before it is sent. */
const MAX_BYTES = 20 * 1024 * 1024

const PROBLEMS: Record<string, string> = {
  too_large: 'This photo is over 20 MB.',
  unreadable: 'This image can’t be read.',
  missing: 'No photo reached the server. Try again.',
}

const UNREACHABLE = 'Sofubo can’t be reached. Check the home Wi-Fi or the VPN, then try again.'

/** Why a photo cannot be sent, known before sending it; null when it can. */
export function photoProblem(file: Pick<File, 'size'>): string | null {
  if (file.size > MAX_BYTES) return PROBLEMS.too_large!
  if (file.size === 0) return PROBLEMS.unreadable!
  return null
}

/** What to say after a failed request to the backend. */
export function sendProblem(error: unknown): string {
  const { statusCode, data } = (error ?? {}) as { statusCode?: number; data?: { error?: string } }
  const known = data?.error && PROBLEMS[data.error]
  if (known) return known
  if (statusCode === 413) return PROBLEMS.too_large!
  if (statusCode) return `Photo not sent: the server answered ${statusCode}.`
  return UNREACHABLE
}

/** Why the latest photo is missing: `useAsyncData` wraps the real error in a 500 of its own. */
export function loadProblem(error: { cause?: unknown }): string {
  const { statusCode } = (error.cause ?? error) as { statusCode?: number }
  return statusCode ? `The server answered ${statusCode}.` : UNREACHABLE
}
