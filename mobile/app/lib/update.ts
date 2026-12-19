const BUILT_AT = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

const OTHER_KEY =
  'This version is signed with another key. Uninstall Sofubo, then install it from Koya’s Artifacts page.'

/** `20261216-0905[-commit]` → "16 Dec 2026, 09:05" (the build host's local time, as written). */
export function versionLabel(version: string | null | undefined): string {
  const parts = /^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(-|$)/.exec(version ?? '')
  if (!parts) return 'Not published'
  const [year, month, day, hour, minute] = parts.slice(1, 6).map(Number) as [
    number,
    number,
    number,
    number,
    number,
  ]
  return BUILT_AT.format(new Date(year, month - 1, day, hour, minute))
}

/** The message of a failed check or install: the update module writes its own in French. */
export function updateError(message: string): string {
  if (/failed to fetch|networkerror|load failed|timed out|abort/i.test(message)) {
    return 'The update server can’t be reached. Check the home Wi-Fi or the VPN, then try again.'
  }
  if (/pas signé par la même clé/.test(message)) return OTHER_KEY
  const answered = /^serveur de mises à jour : (\d+)/.exec(message)
  if (answered) return `The update server answered ${answered[1]}.`
  const failed = /^L'installation a échoué(?: : (.+)|\.)/.exec(message)
  if (failed) return failed[1] ? `Installation failed: ${failed[1]}` : 'Installation failed.'
  if (/^(Téléchargement de l'APK impossible|L'APK téléchargé est corrompu)/.test(message)) {
    return 'The new version could not be downloaded. Try again.'
  }
  return `Update failed: ${message}`
}

/** The part of the updater's state that the APK line reads. */
export interface ApkState {
  readonly apk: { readonly version: string; readonly signerMismatch?: boolean } | null
  readonly apkProgress: number | null
  readonly installing: boolean
  readonly needsPermission: boolean
  readonly error: string | null
}

/** What to say about the APK on offer, and whether "Install" can be pressed. */
export function apkStatus(state: ApkState): { text: string; installable: boolean } | null {
  if (!state.apk) return null
  if (state.apk.signerMismatch) return { text: OTHER_KEY, installable: false }
  if (state.apkProgress !== null) {
    return { text: `Downloading: ${state.apkProgress}%`, installable: false }
  }
  if (state.installing) return { text: 'Installing…', installable: false }
  if (state.error) return { text: updateError(state.error), installable: true }
  if (state.needsPermission) {
    return {
      text: 'Allow Sofubo to install unknown apps, then come back here.',
      installable: true,
    }
  }
  return { text: `Built ${versionLabel(state.apk.version)}`, installable: true }
}
