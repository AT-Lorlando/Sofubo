<script setup lang="ts">
import { versionLabel } from '~/lib/update'

const { apiBase } = useRuntimeConfig().public
const { state } = useUpdate()
</script>

<template>
  <div class="mx-auto flex w-full max-w-md flex-col gap-6 p-4">
    <h1 class="sr-only">Settings</h1>
    <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
      <dt class="text-muted-foreground">Server</dt>
      <dd class="truncate text-right font-mono">{{ apiBase }}</dd>
      <dt class="text-muted-foreground">Interface</dt>
      <dd class="text-right tabular-nums">{{ versionLabel(state.web?.web) }}</dd>
      <dt class="text-muted-foreground">APK</dt>
      <dd class="text-right tabular-nums">{{ versionLabel(state.native?.versionName) }}</dd>
    </dl>
    <NotificationsSettings />
    <UpdateSettings v-if="state.supported" />
  </div>
</template>
