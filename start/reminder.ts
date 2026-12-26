import app from '@adonisjs/core/services/app'
import { reminder } from '#services/reminder'

/** Checks every minute whether the daily reminder is due (web server only). */
const EVERY_MS = 60_000
const timer = setInterval(() => void reminder.check(), EVERY_MS)
timer.unref()
setTimeout(() => void reminder.check(), 5_000).unref()
app.terminating(() => clearInterval(timer))
