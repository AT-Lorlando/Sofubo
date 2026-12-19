import type { HttpContext } from '@adonisjs/core/http'
import { access } from 'node:fs/promises'
import { photoStore } from '#services/photo_store'
import { formatPhotoDate } from '#services/photo_date'

export default class DisplayController {
  async index({ view }: HttpContext) {
    const photo = await photoStore.latest()
    return view.render('display', {
      photo: photo && { url: `/photos/${photo.name}`, date: formatPhotoDate(photo.takenAt) },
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
