import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import env from '#start/env'
import { parsePhotoName, photoName } from '#services/photo_date'

export type StoredPhoto = { name: string; takenAt: Date }
export type Photo = StoredPhoto & { caption: string | null }

/**
 * Photos stored on disk, one file per upload, named after its UTC timestamp. The caption, if any,
 * is a text file of the same name.
 */
export class PhotoStore {
  constructor(private dir: string) {}

  /** Writes the photo atomically (temp file + rename), once its caption is there. */
  async save(jpeg: Buffer, caption: string | null, at: Date = new Date()): Promise<Photo> {
    const name = photoName(at)
    await mkdir(this.dir, { recursive: true })
    const target = join(this.dir, name)
    const captionPath = this.captionPath(name)
    await (caption ? writeFile(captionPath, caption) : rm(captionPath, { force: true }))
    await writeFile(`${target}.tmp`, jpeg)
    await rename(`${target}.tmp`, target)
    return { name, takenAt: parsePhotoName(name)!, caption }
  }

  /** Every photo, the most recent first; none when there is no folder yet. */
  async list(): Promise<StoredPhoto[]> {
    let names: string[]
    try {
      names = await readdir(this.dir)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
      throw error
    }

    return names
      .flatMap((name) => {
        const takenAt = parsePhotoName(name)
        return takenAt ? [{ name, takenAt }] : []
      })
      .sort((a, b) => b.takenAt.getTime() - a.takenAt.getTime())
  }

  async withCaption(photo: StoredPhoto): Promise<Photo> {
    try {
      return { ...photo, caption: await readFile(this.captionPath(photo.name), 'utf8') }
    } catch {
      return { ...photo, caption: null }
    }
  }

  /** The most recent photo, or null when there is none. */
  async latest(): Promise<Photo | null> {
    const [latest] = await this.list()
    return latest ? this.withCaption(latest) : null
  }

  /** Deletes a photo and its caption for good; false when `name` is not a photo name. */
  async delete(name: string): Promise<boolean> {
    const path = this.path(name)
    if (!path) return false
    await rm(path, { force: true })
    await rm(this.captionPath(name), { force: true })
    return true
  }

  /** Absolute path of a photo, or null when `name` is not a photo name. */
  path(name: string): string | null {
    return parsePhotoName(name) ? join(this.dir, name) : null
  }

  private captionPath(name: string): string {
    return join(this.dir, name.replace(/\.jpg$/, '.txt'))
  }
}

/**
 * Resolved against the working directory (the repo root under PM2), never the
 * build folder: `node ace build` wipes `build/` on every deployment.
 */
export const photosDir = resolve(process.cwd(), env.get('PHOTOS_DIR') || 'storage/photos')

export const photoStore = new PhotoStore(photosDir)
