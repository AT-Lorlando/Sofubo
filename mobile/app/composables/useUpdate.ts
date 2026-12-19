import { useAppUpdate } from '@kaji/app-update/vue'

/** "Later" on the banner: until the app restarts. */
const dismissed = ref(false)

/**
 * Updates of the app, through the shared kaji-app-update module: the interface downloads silently
 * and applies at the next background, a new APK shows the banner. Koya serves the files.
 */
export function useUpdate() {
  const { updateManifestUrl } = useRuntimeConfig().public
  return { ...useAppUpdate({ manifestUrl: String(updateManifestUrl) }), dismissed }
}
