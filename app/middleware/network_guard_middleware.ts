import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import { isAllowedHost, isAllowedOrigin } from '#services/network'
import { RETRY_SECONDS } from '#exceptions/handler'

/**
 * Runs before the bodyparser: a refused photo never reaches the disk.
 */
export default class NetworkGuardMiddleware {
  async handle({ request, response, logger }: HttpContext, next: NextFn) {
    response.header('X-Frame-Options', 'DENY')
    response.header('X-Content-Type-Options', 'nosniff')

    const host = request.header('host')
    const origin = request.header('origin')
    const reads = ['GET', 'HEAD'].includes(request.method())

    if (isAllowedHost(host) && (reads || isAllowedOrigin(origin, host))) return next()

    logger.warn({ event: 'network_guard.denied', host, origin }, 'request refused')
    response
      .status(403)
      .header('Content-Type', 'text/plain; charset=utf-8')
      .header('Refresh', String(RETRY_SECONDS))
      .send('Forbidden')
  }
}
