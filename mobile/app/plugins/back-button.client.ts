import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { backAction } from '~/lib/back'

/** Android's Back button. */
export default defineNuxtPlugin(() => {
  if (!Capacitor.isNativePlatform()) return
  const { draft, clear } = useDraft()
  const router = useRouter()
  void App.addListener('backButton', ({ canGoBack }) => {
    const path = router.currentRoute.value.path
    const action = backAction({ path, hasDraft: draft.value !== null, canGoBack })
    if (action === 'cancel') clear()
    else if (action === 'back') router.back()
    else void App.minimizeApp()
  })
})
