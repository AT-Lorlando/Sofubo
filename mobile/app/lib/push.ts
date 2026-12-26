import type { PushState } from '@kaji/mobile'

/** What to say about the registration of this phone with Koya's relay. */
export function pushStatus(s: PushState | null): { text: string; ok: boolean } {
  if (!s) return { ok: true, text: 'Registering this phone…' }
  if (!s.registered) {
    return {
      ok: false,
      text: `This phone is not registered: ${s.error ?? 'unknown error'}. Restart Sofubo to try again.`,
    }
  }
  if (!s.notifications) {
    return {
      ok: false,
      text: 'Notifications are blocked: allow them for Sofubo in the Android settings, then restart Sofubo.',
    }
  }
  return { ok: true, text: 'This phone gets the daily reminder.' }
}

/** Answer of the server's `GET /api/notifications`. */
export interface PushConfig {
  /** Variables the server lacks to send notifications. */
  missing: string[]
  /** "18:00", Paris time. */
  reminderAt: string
}

/** Answer of `POST /api/notifications/test`. */
export type PushOutcome =
  | { status: 'sent'; devices: number }
  | { status: 'skipped'; missing: string[] }
  | { status: 'failed'; reason: string }

/** What to say after a test notification. */
export function testResult(outcome: PushOutcome): { text: string; ok: boolean } {
  if (outcome.status === 'skipped') {
    return {
      ok: false,
      text: `Nothing sent: the server has no ${outcome.missing.join(' and no ')}.`,
    }
  }
  if (outcome.status === 'failed') {
    return { ok: false, text: `Koya did not take the notification: ${outcome.reason}.` }
  }
  if (outcome.devices === 0) return { ok: false, text: 'Koya has no registered phone for Sofubo.' }
  return { ok: true, text: `Sent to ${outcome.devices} phone${outcome.devices > 1 ? 's' : ''}.` }
}
