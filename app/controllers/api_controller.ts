import type { HttpContext } from '@adonisjs/core/http'
import { photoStore, type Photo } from '#services/photo_store'
import { receivePhoto } from '#services/photo_upload'
import { tabletLog } from '#services/tablet'

function present(photo: Photo) {
  return {
    name: photo.name,
    url: `/photos/${photo.name}`,
    takenAt: photo.takenAt.toISOString(),
    caption: photo.caption,
  }
}

/** JSON API of the Android app. */
export default class ApiController {
  async latest() {
    const photo = await photoStore.latest()
    return { photo: photo && present(photo), tablet: await tabletLog.state(photo?.takenAt) }
  }

  async upload(ctx: HttpContext) {
    const result = await receivePhoto(ctx)
    if ('error' in result) {
      return ctx.response.status(result.error === 'too_large' ? 413 : 422).send(result)
    }
    return ctx.response.created({ photo: present(result.photo) })
  }
}
