import { defineConfig } from '@adonisjs/cors'

/**
 * Open to the Android app only: its web view runs on https://localhost (and
 * http://localhost:3000 in development). No credentials: there is no login.
 */
const corsConfig = defineConfig({
  enabled: true,
  origin: (origin) => URL.canParse(origin) && new URL(origin).hostname === 'localhost',
  methods: ['GET', 'HEAD', 'POST'],
  headers: true,
  exposeHeaders: [],
  credentials: false,
  maxAge: 90,
})

export default corsConfig
