import type { PushState } from '@kaji/mobile'

/** Outcome of the registration with Koya's relay; null until it answers. */
export const usePushState = () => useState<PushState | null>('push', () => null)
