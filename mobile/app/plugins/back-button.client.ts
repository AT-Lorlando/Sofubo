import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'

/** Android's Back: drops the draft, else the previous screen, else leaves the app. */
export default defineNuxtPlugin(() => {
  if (!Capacitor.isNativePlatform()) return
  const { draft, clear } = useDraft()
  void App.addListener('backButton', ({ canGoBack }) => {
    if (draft.value) clear()
    else if (canGoBack) window.history.back()
    else void App.minimizeApp()
  })
})
