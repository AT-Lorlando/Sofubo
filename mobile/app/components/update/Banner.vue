<script setup lang="ts">
import { apkStatus } from '~/lib/update'

const { state, dismissed, installApk } = useUpdate()
const { draft } = useDraft()
const route = useRoute()

// Settings has its own line about the APK. Installing restarts the app: the photo goes first.
const status = computed(() =>
  dismissed.value || draft.value || route.path === '/settings' ? null : apkStatus(state)
)
</script>

<template>
  <section
    v-if="status"
    aria-label="App update"
    class="mx-auto mt-4 flex w-[calc(100%-2rem)] max-w-md flex-col gap-3 rounded-lg border bg-card p-4"
  >
    <div class="flex flex-col gap-1" role="status">
      <p class="font-medium">New version of Sofubo</p>
      <p class="text-sm text-muted-foreground tabular-nums">{{ status.text }}</p>
    </div>
    <div class="flex gap-2">
      <Button
        v-if="!state.apk?.signerMismatch"
        type="button"
        class="h-11"
        :disabled="!status.installable"
        @click="installApk()"
      >
        Install
      </Button>
      <Button type="button" variant="ghost" class="h-11" @click="dismissed = true">Later</Button>
    </div>
  </section>
</template>
