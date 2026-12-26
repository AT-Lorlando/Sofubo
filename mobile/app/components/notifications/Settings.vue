<script setup lang="ts">
import { Capacitor } from '@capacitor/core'
import { loadProblem } from '~/lib/photo'
import { pushStatus, testResult, type PushConfig, type PushOutcome } from '~/lib/push'

// The daily reminder: whether this phone and the server are ready, and a test of the whole path.
const api = useApi()
const toast = useToast()
const push = usePushState()
const native = Capacitor.isNativePlatform()

const { data, error, refresh } = useAsyncData('notifications', () =>
  api<PushConfig>('/api/notifications', { timeout: 8_000, retry: 0 })
)
const zone = computed(() => (error.value ? 'error' : data.value ? 'idle' : 'loading'))
const phone = computed(() => pushStatus(push.value))

const sending = ref(false)
async function send() {
  sending.value = true
  try {
    const result = testResult(
      await api<PushOutcome>('/api/notifications/test', {
        method: 'POST',
        timeout: 15_000,
        retry: 0,
      })
    )
    if (result.ok) toast.success(result.text)
    else toast.error(result.text)
  } catch {
    toast.error('The server did not answer.')
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <section aria-labelledby="notifications-title" class="rounded-lg border bg-card">
    <header class="border-b px-4 py-3">
      <h2 id="notifications-title" class="text-sm font-medium">Daily reminder</h2>
    </header>
    <div class="flex flex-col gap-3 px-4 py-3 text-sm">
      <p v-if="native" data-test="phone" :class="phone.ok ? '' : 'text-warning'">
        {{ phone.text }}
      </p>
      <KajiDataState :status="zone" :error="error && loadProblem(error)" @retry="refresh()">
        <div v-if="data" class="flex flex-col items-start gap-3">
          <p>At {{ data.reminderAt }}, if no photo was sent that day.</p>
          <p v-if="data.missing.length" class="text-warning">
            The server sends nothing yet: it has no {{ data.missing.join(' and no ') }}.
          </p>
          <Button v-else variant="outline" class="min-h-11" :loading="sending" @click="send">
            Send a test notification
          </Button>
        </div>
      </KajiDataState>
    </div>
  </section>
</template>
