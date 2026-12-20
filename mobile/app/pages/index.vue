<script setup lang="ts">
import { Input } from '#kaji/components/ui/input'
import { Label } from '#kaji/components/ui/label'
import { formatDateTime } from '#kaji/lib/format'
import { apiUrl } from '~/lib/api'
import type { Photo } from '~/lib/draft'
import { loadProblem } from '~/lib/photo'
import { tabletStatus, type Tablet } from '~/lib/tablet'

const api = useApi()
const toast = useToast()
const { apiBase } = useRuntimeConfig().public
const { draft, caption, problem, blocked, sending, pick, pickCancelled, set, block, clear, send } =
  useDraft()

const load = () =>
  api<{ photo: Photo | null; tablet?: Tablet }>('/api/photo', { timeout: 8_000, retry: 0 })
const { data, status, error, refresh } = useAsyncData('photo', load)
const latest = computed(() => data.value?.photo ?? null)
const tablet = computed(() => tabletStatus(data.value?.tablet))
const zone = computed(() => {
  if (status.value === 'pending' || status.value === 'idle') {
    return data.value ? 'refreshing' : 'loading'
  }
  if (status.value === 'error') return 'error'
  return latest.value ? 'idle' : 'empty'
})

const TABLET_LEVELS = {
  ok: { icon: 'lucide:check', class: 'text-success' },
  waiting: { icon: 'lucide:clock', class: '' },
  lost: { icon: 'lucide:triangle-alert', class: 'text-warning' },
}

/** The tablet comes every 5 minutes: follow it while the latest photo is on screen. */
const FOLLOW_MS = 30_000
let timer: ReturnType<typeof setInterval> | undefined
async function follow() {
  if (document.visibilityState !== 'visible' || draft.value || !data.value) return
  try {
    data.value = await load()
  } catch {
    // The photo stays on screen, without a state of the tablet that may no longer be true.
    data.value = { photo: latest.value }
  }
}
onMounted(() => {
  document.addEventListener('visibilitychange', follow)
  timer = setInterval(follow, FOLLOW_MS)
})
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', follow)
  clearInterval(timer)
})

const preview = ref<string | null>(null)
watch(
  draft,
  (file, _previous, onCleanup) => {
    preview.value = file && URL.createObjectURL(file)
    const url = preview.value
    if (url) onCleanup(() => URL.revokeObjectURL(url))
  },
  { immediate: true }
)

function previewFailed() {
  preview.value = null
  block('This image can’t be read. HEIC photos are not supported: use JPEG in the camera settings.')
}

const camera = useTemplateRef<HTMLInputElement>('camera')
const gallery = useTemplateRef<HTMLInputElement>('gallery')

function picked(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) set(file)
  // The same photo can be picked again after a cancel.
  input.value = ''
}

async function submit() {
  const photo = await send()
  if (!photo) return
  data.value = { photo }
  // Clears the error of a first load made off the VPN.
  void refresh()
  toast.success(
    draft.value
      ? 'The previous photo was sent. This one is not sent yet.'
      : 'Photo sent. The tablet shows it within 5 minutes.'
  )
}
</script>

<template>
  <div class="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
    <template v-if="draft">
      <h1 class="sr-only">Photo to send</h1>
      <img
        v-if="preview"
        :src="preview"
        alt="Photo to send"
        class="max-h-[60dvh] w-full rounded-lg bg-muted object-contain"
        @error="previewFailed"
      />
      <div class="flex flex-col gap-2">
        <Label for="caption">Caption (optional)</Label>
        <Input
          id="caption"
          v-model="caption"
          class="h-12"
          maxlength="100"
          autocomplete="off"
          enterkeyhint="done"
          :disabled="sending"
          @keydown.enter="($event.target as HTMLInputElement).blur()"
        />
      </div>
      <p v-if="problem" role="alert" class="text-sm text-destructive">{{ problem }}</p>
      <div class="flex gap-2">
        <Button
          type="button"
          variant="outline"
          class="h-12 flex-1"
          :disabled="sending"
          @click="clear()"
        >
          Cancel
        </Button>
        <Button
          type="button"
          class="h-12 flex-1"
          :loading="sending"
          :disabled="blocked"
          @click="submit()"
        >
          Send photo
        </Button>
      </div>
    </template>

    <template v-else>
      <h1 class="sr-only">Latest photo</h1>
      <KajiDataState :status="zone" :error="error && loadProblem(error)" @retry="refresh()">
        <template #empty>
          <KajiEmptyState icon="lucide:image" title="No photo sent yet" />
        </template>
        <figure v-if="latest" class="flex flex-col gap-2">
          <img
            :src="apiUrl(String(apiBase), latest.url)"
            alt="Latest photo sent"
            class="max-h-[60dvh] w-full rounded-lg bg-muted object-contain"
          />
          <figcaption class="flex flex-col gap-1 text-center text-sm text-muted-foreground">
            <span v-if="latest.caption" class="text-base text-foreground">{{
              latest.caption
            }}</span>
            <span>Sent {{ formatDateTime(latest.takenAt) }}</span>
            <span
              v-if="tablet"
              class="flex items-center justify-center gap-2"
              :class="TABLET_LEVELS[tablet.level].class"
              data-test="tablet"
            >
              <Icon :name="TABLET_LEVELS[tablet.level].icon" aria-hidden="true" />
              {{ tablet.text }}
            </span>
          </figcaption>
        </figure>
      </KajiDataState>
      <div class="flex flex-col gap-2">
        <Button type="button" class="h-12" @click="pick(() => camera?.click())">
          <Icon name="lucide:camera" aria-hidden="true" />
          Take a photo
        </Button>
        <Button type="button" variant="outline" class="h-12" @click="pick(() => gallery?.click())">
          <Icon name="lucide:images" aria-hidden="true" />
          Choose a photo
        </Button>
      </div>
    </template>

    <input
      ref="camera"
      type="file"
      accept="image/*"
      capture="environment"
      class="hidden"
      data-test="camera"
      @change="picked"
      @cancel="pickCancelled"
    />
    <input
      ref="gallery"
      type="file"
      accept="image/*"
      class="hidden"
      data-test="gallery"
      @change="picked"
      @cancel="pickCancelled"
    />
  </div>
</template>
