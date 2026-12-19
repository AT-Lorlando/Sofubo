import { rm } from 'node:fs/promises'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

/**
 * Wraps the bodyparser, which writes every uploaded file to the temp folder:
 * an original never outlives its request, whatever happens to it later (it
 * keeps its EXIF, GPS included).
 */
export default class UploadsMiddleware {
  async handle({ request }: HttpContext, next: NextFn) {
    if (!request.is(['multipart/form-data'])) return next()

    try {
      return await next()
    } finally {
      const files = Object.values(request.allFiles()).flat()
      await Promise.all(files.map((file) => file.tmpPath && rm(file.tmpPath, { force: true })))
    }
  }
}
