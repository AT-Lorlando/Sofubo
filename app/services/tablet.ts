import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { photosDir } from '#services/photo_store'

/** The tablet loads its page every 5 minutes: two loads missed, and it is gone. */
const OFFLINE_AFTER = 12 * 60_000

/** `photo`: name of the most recent photo it has displayed. */
type Visit = { at: Date; photo: string | null }

export type TabletState = {
  seenAt: Date | null
  online: boolean
  /** It has displayed the latest photo. */
  shown: boolean
}

/** Remembers the last time the tablet loaded its page, in a file that outlives a restart. */
export class TabletLog {
  private path: string

  constructor(private dir: string) {
    this.path = join(dir, 'tablet-seen')
  }

  async seen(photo: string | null, at: Date = new Date()): Promise<void> {
    await mkdir(this.dir, { recursive: true })
    await writeFile(`${this.path}.tmp`, JSON.stringify({ at, photo }))
    await rename(`${this.path}.tmp`, this.path)
  }

  /** The last visit; null when there was none, or when its file cannot be read. */
  async last(): Promise<Visit | null> {
    try {
      const { at, photo } = JSON.parse(await readFile(this.path, 'utf8'))
      const date = new Date(at)
      return Number.isNaN(date.getTime()) ? null : { at: date, photo }
    } catch {
      return null
    }
  }

  /** `latest`: name of the latest photo, when there is one. */
  async state(latest: string | undefined, now: Date = new Date()): Promise<TabletState> {
    const visit = await this.last()
    if (!visit) return { seenAt: null, online: false, shown: false }
    return {
      seenAt: visit.at,
      online: now.getTime() - visit.at.getTime() <= OFFLINE_AFTER,
      shown: latest !== undefined && visit.photo === latest,
    }
  }
}

export const tabletLog = new TabletLog(photosDir)
