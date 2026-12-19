import type { HttpContext } from '@adonisjs/core/http'
import { photoStore, type Photo } from '#services/photo_store'
import { receivePhoto } from '#services/photo_upload'

function present(photo: Photo) {
  return { name: photo.name, url: `/photos/${photo.name}`, takenAt: photo.takenAt.toISOString() }
}

/** JSON API of the Android app. */
export default class ApiController {
  async latest() {
    const photo = await photoStore.latest()
    return { photo: photo && present(photo) }
  }

  async upload(ctx: HttpContext) {
    const result = await receivePhoto(ctx)
    if ('error' in result) {
      return ctx.response.status(result.error === 'too_large' ? 413 : 422).send(result)
    }
    return ctx.response.created({ photo: present(result.photo) })
  }
}
