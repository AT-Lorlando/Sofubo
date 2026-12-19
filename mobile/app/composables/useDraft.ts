import { Capacitor } from '@capacitor/core'
import { CapacitorUpdater } from '@capgo/capacitor-updater'
import { createDraft } from '~/lib/draft'

/** "kill": the update waits for `release`, or for the next start of the app. */
const updates = {
  hold: () => CapacitorUpdater.setMultiDelay({ delayConditions: [{ kind: 'kill' }] }),
  release: () => CapacitorUpdater.cancelDelay(),
}

let instance: ReturnType<typeof createDraft> | null = null

/** One draft for the whole app: the page, the share plugin and the Back button act on it. */
export function useDraft() {
  instance ??= createDraft(useApi(), Capacitor.isNativePlatform() ? updates : undefined)
  return instance
}
