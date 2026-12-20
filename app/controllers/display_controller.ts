import type { HttpContext } from '@adonisjs/core/http'
import { access } from 'node:fs/promises'
import { photoToShow } from '#services/memory'
import { photoStore } from '#services/photo_store'
import { formatMemoryDate, formatPhotoDate } from '#services/photo_date'
import { tabletLog } from '#services/tablet'

export default class DisplayController {
  /** The page of the tablet: each load, from any browser, counts as a sign of life. */
  async index({ view, logger }: HttpContext) {
    const now = new Date()
    const photos = await photoStore.list()
    const lastVisit = await tabletLog.last()
    const shown = photoToShow(photos, now, lastVisit?.photo ?? null)
    const photo = shown && (await photoStore.withCaption(shown.photo))
    try {
      // A memory only comes once the latest photo was displayed.
      await tabletLog.seen(photos[0]?.name ?? null, now)
    } catch (err) {
      logger.warn({ event: 'tablet.not_recorded', err }, 'visit of the tablet not recorded')
    }
    return view.render('display', {
      photo: photo && {
        url: `/photos/${photo.name}`,
        caption: photo.caption,
        long: (photo.caption?.length ?? 0) > 45,
        date: shown.memory
          ? `Souvenir · ${formatMemoryDate(photo.takenAt, now)}`
          : formatPhotoDate(photo.takenAt),
      },
    })
  }

  /** Streams a stored photo; 404 for a name that is not a photo or does not exist. */
  async photo({ params, response }: HttpContext) {
    const path = photoStore.path(params.name)
    if (!path) return response.notFound('Not found')
    try {
      await access(path)
    } catch {
      return response.notFound('Not found')
    }
    response.header('Cache-Control', 'public, max-age=31536000, immutable')
    return response.download(path)
  }
}
