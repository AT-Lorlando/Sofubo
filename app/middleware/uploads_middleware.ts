import { rm } from 'node:fs/promises'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

/**
 * Runs before the bodyparser, which writes every uploaded file to the temp
 * folder. Only the signed-in admin may send files, and an original never
 * outlives its request, whatever refuses it later (it keeps its EXIF, GPS included).
 */
export default class UploadsMiddleware {
  async handle({ request, session, response }: HttpContext, next: NextFn) {
    if (!request.is(['multipart/form-data'])) return next()
    if (session.get('admin') !== true) return response.redirect('/admin/login')

    try {
      return await next()
    } finally {
      const files = Object.values(request.allFiles()).flat()
      await Promise.all(files.map((file) => file.tmpPath && rm(file.tmpPath, { force: true })))
    }
  }
}
