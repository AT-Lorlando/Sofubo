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
  // Not awaited: the hooks run one after another, and a photo shared from the gallery must not
  // wait for the permission prompt or for an unreachable relay.
  nuxtApp.hook('app:mounted', () => {
    void startPush().then(state => (push.value = state))
  })
})
