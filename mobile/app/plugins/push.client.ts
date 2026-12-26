import { Capacitor } from '@capacitor/core'
import { startPush } from '@kaji/mobile'
import { useNotificationOpened } from '@kaji/mobile/vue'

/**
 * Android app only: registers the phone with Koya's relay, which brings the daily reminder. A
 * touch on a notification opens its page.
 */
export default defineNuxtPlugin(nuxtApp => {
  if (!Capacitor.isNativePlatform()) return
  const push = usePushState()
  useNotificationOpened(useRouter())
  nuxtApp.hook('app:mounted', async () => {
    push.value = await startPush()
  })
})
