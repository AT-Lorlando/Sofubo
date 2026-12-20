import type { HttpContext } from '@adonisjs/core/http'
import { readFile } from 'node:fs/promises'
import { cleanCaption } from '#services/caption'
import { processImage } from '#services/image_processor'
import { photoStore, type Photo } from '#services/photo_store'

export type UploadError = 'missing' | 'too_large' | 'unreadable'

/** Stores the `photo` file of the request and its `caption`, or says why it cannot. */
export async function receivePhoto({
  request,
  logger,
}: HttpContext): Promise<{ photo: Photo } | { error: UploadError }> {
  const file = request.file('photo', { size: '20mb' })
  if (file?.hasErrors) return { error: 'too_large' }
  if (!file?.tmpPath) return { error: 'missing' }

  let jpeg: Buffer
  try {
    jpeg = await processImage(await readFile(file.tmpPath))
  } catch (err) {
    logger.warn({ event: 'photo.rejected', err, extname: file.extname }, 'photo rejected')
    return { error: 'unreadable' }
  }

  const photo = await photoStore.save(jpeg, cleanCaption(request.input('caption')))
  logger.info({ event: 'photo.uploaded', photo: photo.name, bytes: jpeg.length }, 'photo uploaded')
  return { photo }
}
