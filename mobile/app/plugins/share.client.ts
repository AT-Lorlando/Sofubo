import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'

/** android/app/src/main/java/fr/astronix/sofubo/ShareTargetPlugin.java */
interface ShareTargetPlugin {
  /** The photo shared with the app and not taken yet. */
  take(): Promise<{ photo: { path: string; type: string } | null }>
  addListener(event: 'shared', listener: () => void): Promise<PluginListenerHandle>
}

const ShareTarget = registerPlugin<ShareTargetPlugin>('ShareTarget')

/** Share → Sofubo in the gallery: the photo opens as a draft. */
export default defineNuxtPlugin(nuxtApp => {
  if (!Capacitor.isNativePlatform()) return
  const { set } = useDraft()
  const router = useRouter()
  const toast = useToast()

  async function take() {
    try {
      const { photo } = await ShareTarget.take()
      if (!photo) return
      const response = await fetch(Capacitor.convertFileSrc(photo.path))
      if (!response.ok) throw new Error(`shared photo: ${response.status}`)
      set(new File([await response.blob()], 'photo', { type: photo.type }))
      await router.push('/')
    } catch {
      toast.error('The shared photo can’t be read. Choose it from the app.')
    }
  }

  nuxtApp.hook('app:mounted', async () => {
    await ShareTarget.addListener('shared', () => void take())
    await take()
  })
})
