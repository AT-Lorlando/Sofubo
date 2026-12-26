// Run before `nuxt generate`: both addresses are frozen into the app, and an empty manifest address
// would stop the app from confirming its interface, which would then be rolled back.
const missing = [
  'NUXT_PUBLIC_API_BASE',
  'NUXT_PUBLIC_UPDATE_MANIFEST_URL',
  'PUSH_RELAY_URL',
].filter(name => !/^https?:\/\/[^/]/i.test((process.env[name] ?? '').trim()))

if (missing.length) {
  process.stderr.write(`Full http(s) address needed in: ${missing.join(', ')} (see README)\n`)
  process.exit(1)
}
