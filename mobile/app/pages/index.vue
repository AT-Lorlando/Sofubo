<script setup lang="ts">
import { formatDateTime } from '#kaji/lib/format'
import { apiUrl } from '~/lib/api'
import type { Photo } from '~/lib/draft'
import { loadProblem } from '~/lib/photo'

const api = useApi()
const toast = useToast()
const { apiBase } = useRuntimeConfig().public
const { draft, problem, blocked, sending, pick, pickCancelled, set, block, clear, send } =
  useDraft()

const { data, status, error, refresh } = useAsyncData('photo', () =>
  api<{ photo: Photo | null }>('/api/photo', { timeout: 8_000, retry: 0 })
)
const latest = computed(() => data.value?.photo ?? null)
const zone = computed(() => {
  if (status.value === 'pending' || status.value === 'idle') {
    return data.value ? 'refreshing' : 'loading'
  }
  if (status.value === 'error') return 'error'
  return latest.value ? 'idle' : 'empty'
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
          <figcaption class="text-center text-sm text-muted-foreground">
            Sent {{ formatDateTime(latest.takenAt) }}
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
