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

/** Upload page for a browser, when the Android app is not at hand. */
export default class AdminController {
  async index({ request, view }: HttpContext) {
    const { sent, error } = request.qs()
    const photo = await photoStore.latest()
    return view.render('admin', {
      sent: sent !== undefined,
      error: Object.hasOwn(ERRORS, error ?? '') ? ERRORS[error as UploadError] : null,
      captionMax: CAPTION_MAX,
      photo: photo && {
        url: `/photos/${photo.name}`,
        caption: photo.caption,
        date: formatPhotoDate(photo.takenAt),
      },
    })
  }

  async upload(ctx: HttpContext) {
    const result = await receivePhoto(ctx)
    return ctx.response.redirect(
      'error' in result ? `/admin?error=${result.error}` : '/admin?sent=1'
    )
  }
}
