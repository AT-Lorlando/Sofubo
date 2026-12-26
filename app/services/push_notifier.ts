import logger from '@adonisjs/core/services/logger'
import env from '#start/env'

/** Limits of Koya's relay (`POST /push/<app>`). */
const TITLE_MAX = 80
const TEXT_MAX = 500
const TIMEOUT_MS = 10_000

export interface PushNotification {
  /** For the logs, which hold no content: `report.ready`, `sync.failed`… */
  kind: string
  title: string
  /** Goes through Google (FCM). */
  text: string
  /** Page of the app a touch opens, e.g. `/reports/12`. */
  url: string
  /** Replaces the previous notification with the same tag. 64 characters at most. */
  tag: string
}

export type PushOutcome =
  /** `devices`: phones reached, 0 when none is registered. */
  | { status: 'sent'; devices: number }
  | { status: 'skipped'; missing: string[] }
  | { status: 'failed'; reason: string }

function cut(value: string, max: number): string {
  const v = value.trim()
  return v.length > max ? `${v.slice(0, max - 1).trimEnd()}…` : v
}

/**
 * Notifies the Android app through Koya's relay (`PUSH_URL`, bearer `PUSH_TOKEN`). Best effort:
 * never throws, and sends nothing while a variable is missing.
 */
export class PushNotifier {
  constructor(private timeoutMs = TIMEOUT_MS) {}

  /** Variables still to set. Read on every call so tests can toggle them. */
  missing(): string[] {
    return (['PUSH_URL', 'PUSH_TOKEN'] as const).filter((name) => !env.get(name)?.trim())
  }

  async notify(n: PushNotification): Promise<PushOutcome> {
    const { kind } = n
    const missing = this.missing()
    if (missing.length) {
      logger.debug({ event: 'push.skipped', kind, missing }, 'push relay not configured')
      return { status: 'skipped', missing }
    }
    try {
      const res = await fetch(env.get('PUSH_URL')!.trim(), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.get('PUSH_TOKEN')!.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: cut(n.title, TITLE_MAX),
          text: cut(n.text, TEXT_MAX),
          url: n.url,
          tag: n.tag,
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      })
      const answer = (await res.json().catch(() => null)) as { sent?: number; code?: string } | null
      if (!res.ok) {
        logger.warn(
          { event: 'push.refused', kind, status: res.status, code: answer?.code },
          'push relay refused a message'
        )
        return { status: 'failed', reason: `HTTP ${res.status}` }
      }
      const devices = answer?.sent ?? 0
      logger.info({ event: 'push.sent', kind, devices }, 'notification sent')
      return { status: 'sent', devices }
    } catch (err) {
      // fetch hides the reason (ECONNREFUSED, a refused certificate) in the cause.
      const cause = ((err as Error)?.cause ?? err) as NodeJS.ErrnoException
      // A timeout is a DOMException, whose `code` is a number: its name says more (TimeoutError).
      const code = typeof cause?.code === 'string' ? cause.code : null
      const reason = String(code ?? cause?.name ?? cause?.message ?? cause)
      logger.warn({ event: 'push.unreachable', kind, err: reason }, 'push relay unreachable')
      return { status: 'failed', reason }
    }
  }
}
