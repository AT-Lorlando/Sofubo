import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { photosDir } from '#services/photo_store'

/** The tablet loads its page every 5 minutes: two loads missed, and it is gone. */
const OFFLINE_AFTER = 12 * 60_000

export type TabletState = {
  seenAt: Date | null
  online: boolean
  /** It has loaded its page since the latest photo arrived. */
  shown: boolean
}

/** Remembers the last time the tablet loaded its page, in a file that outlives a restart. */
export class TabletLog {
  private path: string

  constructor(private dir: string) {
    this.path = join(dir, 'tablet-seen')
  }

  async seen(at: Date = new Date()): Promise<void> {
    await mkdir(this.dir, { recursive: true })
    await writeFile(`${this.path}.tmp`, at.toISOString())
    await rename(`${this.path}.tmp`, this.path)
  }

  /** `takenAt`: the latest photo, when there is one. */
  async state(takenAt: Date | undefined, now: Date = new Date()): Promise<TabletState> {
    const seenAt = await this.lastSeen()
    if (!seenAt) return { seenAt: null, online: false, shown: false }
    return {
      seenAt,
      online: now.getTime() - seenAt.getTime() <= OFFLINE_AFTER,
      shown: takenAt !== undefined && seenAt >= takenAt,
    }
  }

  private async lastSeen(): Promise<Date | null> {
    let text: string
    try {
      text = await readFile(this.path, 'utf8')
    } catch {
      return null
    }
    const date = new Date(text)
    return Number.isNaN(date.getTime()) ? null : date
  }
}

export const tabletLog = new TabletLog(photosDir)
