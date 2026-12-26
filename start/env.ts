import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  APP_KEY: Env.schema.string(),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.enum.optional([
    'trace',
    'debug',
    'info',
    'warn',
    'error',
    'fatal',
  ] as const),

  /** Where photos are stored (relative to the working directory, or absolute) */
  PHOTOS_DIR: Env.schema.string.optional(),

  /** Koya's push relay for this app (`…/api/v1/push/sofubo`) and its sender token */
  PUSH_URL: Env.schema.string.optional(),
  PUSH_TOKEN: Env.schema.string.optional(),
})
