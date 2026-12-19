<script setup lang="ts">
import { apkStatus, updateError, versionLabel } from '~/lib/update'

const { state, check, installApk, applyWebNow, resetWeb } = useUpdate()
const { draft } = useDraft()
const confirm = useConfirm()
const toast = useToast()

const apk = computed(() => apkStatus(state))
/** A check asked from here has ended: its result shows, even when there is nothing new. */
const checked = ref(false)
async function look() {
  checked.value = false
  await check(true)
  checked.value = true
}

async function apply() {
  try {
    await applyWebNow()
  } catch (error) {
    toast.error(updateError((error as Error).message))
  }
}

async function backToBuiltin() {
  const ok = await confirm({
    title: 'Go back to the built-in interface?',
    consequence: 'Sofubo restarts with the interface of the installed APK and skips this version.',
    action: 'Go back',
    variant: 'default',
  })
  if (!ok) return
  try {
    await resetWeb()
  } catch (error) {
    toast.error(updateError((error as Error).message))
  }
}
</script>

<template>
  <section aria-label="Updates" class="flex flex-col gap-4">
    <p v-if="draft" class="text-sm text-muted-foreground">
      A photo is waiting. Send or cancel it before updating: Sofubo restarts.
    </p>
    <div v-if="state.webPending" class="flex flex-col gap-2">
      <p class="text-sm">
        New interface ({{ versionLabel(state.webPending.version) }}): applied when you leave the
        app.
      </p>
      <Button type="button" class="h-11" :disabled="!!draft" @click="apply()">Apply now</Button>
    </div>

    <div v-if="apk" class="flex flex-col gap-2">
      <p class="text-sm tabular-nums">New APK. {{ apk.text }}</p>
      <Button
        v-if="!state.apk?.signerMismatch"
        type="button"
        class="h-11"
        :disabled="!apk.installable || !!draft"
        @click="installApk()"
      >
        Install the APK
      </Button>
    </div>

    <p v-if="state.error && !apk" class="text-sm text-destructive" role="alert">
      {{ updateError(state.error) }}
    </p>
    <p
      v-else-if="checked && !apk && !state.webPending"
      class="text-sm text-muted-foreground"
      role="status"
    >
      Sofubo is up to date.
    </p>

    <Button type="button" variant="outline" class="h-11" :loading="state.checking" @click="look()">
      Check for updates
    </Button>
    <Button type="button" variant="ghost" class="h-11" :disabled="!!draft" @click="backToBuiltin()">
      Back to the built-in interface
    </Button>
  </section>
</template>
