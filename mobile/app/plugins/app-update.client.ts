import { Capacitor } from '@capacitor/core'

/**
 * Once mounted, confirms this interface to Capgo (else it goes back to the previous one after
 * 10 s), then looks for an update; the module looks again each time the app comes back.
 */
export default defineNuxtPlugin(nuxtApp => {
  if (!Capacitor.isNativePlatform()) return
  const { start } = useUpdate()
  nuxtApp.hook('app:mounted', () => {
    void start()
  })
})
