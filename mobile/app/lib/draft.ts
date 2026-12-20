import { ref, shallowRef } from 'vue'
import { photoProblem, sendProblem } from './photo'

/** A photo stored by the backend. */
export interface Photo {
  name: string
  /** Path on the backend. */
  url: string
  /** ISO date. */
  takenAt: string
  caption: string | null
}

const REACH_MS = 8_000
const UPLOAD_MS = 120_000

type Api = <T>(path: string, options?: Parameters<typeof $fetch>[1]) => Promise<T>

/**
 * A downloaded interface is applied, and the page reloaded, when the app leaves the screen. Opening
 * the camera or turning the VPN on does that too: the update has to wait for the photo.
 */
interface Updates {
  hold(): Promise<unknown>
  release(): Promise<unknown>
}

/** The photo taken, chosen or shared, until it is sent. */
export function createDraft(api: Api, updates?: Updates) {
  const draft = shallowRef<File | null>(null)
  const caption = ref('')
  const problem = ref<string | null>(null)
  /** The photo itself is at fault: sending it again would not help. */
  const blocked = ref(false)
  const sending = ref(false)

  // A refusal only means that the update may come at a bad time.
  const hold = () => updates?.hold().catch(() => {})
  const release = () => void updates?.release().catch(() => {})

  /** Opens the camera or the gallery. */
  async function pick(open: () => void) {
    await hold()
    open()
  }

  function pickCancelled() {
    if (!draft.value) release()
  }

  function set(file: File) {
    void hold()
    draft.value = file
    caption.value = ''
    problem.value = photoProblem(file)
    blocked.value = problem.value !== null
  }

  function block(reason: string) {
    problem.value = reason
    blocked.value = true
  }

  function clear() {
    if (sending.value) return
    release()
    draft.value = null
    caption.value = ''
    problem.value = null
    blocked.value = false
  }

  /** Sends the draft; a failure keeps it. Returns the stored photo, or null. */
  async function send(): Promise<Photo | null> {
    const file = draft.value
    if (!file || sending.value || blocked.value) return null
    // Another photo may take its place, with its own caption, before the upload starts.
    const text = caption.value
    sending.value = true
    problem.value = null
    try {
      // Off the VPN nothing answers: find out in seconds, not at the end of the upload's delay.
      await api('/api/photo', { timeout: REACH_MS, retry: 0 })
      const body = new FormData()
      body.append('caption', text)
      body.append('photo', file, file.name || 'photo')
      const { photo } = await api<{ photo: Photo }>('/api/photos', {
        method: 'POST',
        body,
        timeout: UPLOAD_MS,
        retry: 0,
      })
      // Another photo may have been shared meanwhile: it stays.
      if (draft.value === file) {
        draft.value = null
        caption.value = ''
        release()
      }
      return photo
    } catch (error) {
      if (draft.value === file) problem.value = sendProblem(error)
      else {
        problem.value = ['The previous photo was not sent.', problem.value]
          .filter(Boolean)
          .join(' ')
      }
      return null
    } finally {
      sending.value = false
    }
  }

  return { draft, caption, problem, blocked, sending, pick, pickCancelled, set, block, clear, send }
}
