/** What Android's Back does. */
export function backAction(state: {
  path: string
  hasDraft: boolean
  canGoBack: boolean
}): 'cancel' | 'back' | 'leave' {
  // Elsewhere the photo is out of sight: dropping it would go unnoticed.
  if (state.hasDraft && state.path === '/') return 'cancel'
  return state.canGoBack ? 'back' : 'leave'
}
