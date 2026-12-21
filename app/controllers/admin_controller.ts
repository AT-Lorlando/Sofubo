import type { HttpContext } from '@adonisjs/core/http'
import { photoStore } from '#services/photo_store'
import { formatPhotoDate } from '#services/photo_date'
import { CAPTION_MAX } from '#services/caption'
import { receivePhoto, type UploadError } from '#services/photo_upload'

const ERRORS: Record<UploadError, string> = {
  missing: 'Aucune photo reçue',
  too_large: 'Photo trop lourde (20 Mo maximum)',
  unreadable: 'Image illisible',
}

/** Page for a browser: upload when the Android app is not at hand, and deletion. */
export default class AdminController {
  async index({ request, view }: HttpContext) {
    const { sent, deleted, error } = request.qs()
    const stored = await photoStore.list()
    const photos = await Promise.all(stored.map((photo) => photoStore.withCaption(photo)))
    return view.render('admin', {
      sent: sent !== undefined,
      deleted: deleted !== undefined,
      error: Object.hasOwn(ERRORS, error ?? '') ? ERRORS[error as UploadError] : null,
      captionMax: CAPTION_MAX,
      photos: photos.map((photo) => ({
        url: `/photos/${photo.name}`,
        deleteUrl: `/admin/photos/${photo.name}/delete`,
        caption: photo.caption,
        date: formatPhotoDate(photo.takenAt),
      })),
    })
  }

  async upload(ctx: HttpContext) {
    const result = await receivePhoto(ctx)
    return ctx.response.redirect(
      'error' in result ? `/admin?error=${result.error}` : '/admin?sent=1'
    )
  }

  async destroy({ params, response, logger }: HttpContext) {
    if (!(await photoStore.delete(params.name))) return response.notFound('Not found')
    logger.info({ event: 'photo.deleted', photo: params.name }, 'photo deleted')
    return response.redirect('/admin?deleted=1')
  }
}
