import logger from '@adonisjs/core/services/logger'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parisDay, parisHour } from '#services/photo_date'
import { photoStore, photosDir } from '#services/photo_store'
import { PushNotifier, type PushNotification, type PushOutcome } from '#services/push_notifier'

/** Paris time. */
export const REMINDER_HOUR = 18
const RETRY_MS = 10 * 60_000

/** From 18:00 to midnight, Paris time, when no photo left today and no reminder was sent. */
export function reminderDue(now: Date, latest: Date | null, sentDay: string | null): boolean {
  const today = parisDay(now)
  if (parisHour(now) < REMINDER_HOUR || sentDay === today) return false
  return !latest || parisDay(latest) !== today
}

export type ReminderResult = 'sent' | 'not_due' | 'waiting' | 'skipped' | 'failed' | 'error'

type Store = { latest(): Promise<{ takenAt: Date } | null> }
type Notifier = { notify(notification: PushNotification): Promise<PushOutcome> }

/**
 * The daily reminder on the phone. The day of the last one is kept in a file, so a restart neither
 * skips nor doubles it.
 */
export class Reminder {
  private path: string
  private retryAt = 0
  /** Also kept here, so a file that cannot be written never makes it ring every minute. */
  private sentToday: string | null = null

  constructor(
    private store: Store,
    private notifier: Notifier,
    private dir: string
  ) {
    this.path = join(dir, 'reminder-sent')
  }

  /** Never throws: it runs on a timer. */
  async check(now: Date = new Date()): Promise<ReminderResult> {
    try {
      const latest = await this.store.latest()
      const today = parisDay(now)
      const sentDay = this.sentToday === today ? today : await this.sentDay()
      if (!reminderDue(now, latest?.takenAt ?? null, sentDay)) return 'not_due'
      if (now.getTime() < this.retryAt) return 'waiting'

      const outcome = await this.notifier.notify({
        kind: 'reminder.daily',
        title: 'No photo sent today',
        text: 'Take one for the tablet before the evening ends.',
        url: '/',
        tag: 'reminder',
      })
      if (outcome.status === 'skipped') return 'skipped'
      if (outcome.status === 'failed') {
        this.retryAt = now.getTime() + RETRY_MS
        return 'failed'
      }
      this.sentToday = today
      await this.record(today)
      return 'sent'
    } catch (err) {
      logger.warn({ event: 'reminder.failed', err }, 'daily reminder not checked')
      return 'error'
    }
  }

  private async sentDay(): Promise<string | null> {
    try {
      const day = await readFile(this.path, 'utf8')
      return day.trim()
    } catch {
      return null
    }
  }

  private async record(day: string) {
    await mkdir(this.dir, { recursive: true })
    await writeFile(`${this.path}.tmp`, day)
    await rename(`${this.path}.tmp`, this.path)
  }
}

export const reminder = new Reminder(photoStore, new PushNotifier(), photosDir)
