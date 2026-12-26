// Writes android/app/google-services.json from GOOGLE_SERVICES_JSON (Koya pipeline variable):
// the repo is public, the file never goes into it. Without the variable, an existing file is kept.
// Fails when neither gives Firebase settings for this app: an APK without them gets no reminder.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const PACKAGE = 'fr.astronix.sofubo'
const file = new URL('../android/app/google-services.json', import.meta.url)
const given = (process.env.GOOGLE_SERVICES_JSON ?? '').trim()

function fail(message) {
  process.stderr.write(`google-services.json: ${message}\n`)
  process.exit(1)
}

const text = given || (existsSync(file) ? readFileSync(file, 'utf8') : '')
if (!text) fail('set GOOGLE_SERVICES_JSON (see README)')

let json
try {
  json = JSON.parse(text)
} catch {
  fail('not valid JSON')
}
const ours = (json.client ?? []).some(
  c => c.client_info?.android_client_info?.package_name === PACKAGE
)
if (!ours) fail(`no Android app ${PACKAGE} in it`)

if (given) writeFileSync(file, `${JSON.stringify(json, null, 2)}\n`)
