import { describe, expect, it } from 'vitest'
import { backAction } from '../back'

describe('backAction', () => {
  it('cancels the photo on its own screen', () => {
    expect(backAction({ path: '/', hasDraft: true, canGoBack: true })).toBe('cancel')
  })

  it('keeps the photo when leaving another screen', () => {
    expect(backAction({ path: '/settings', hasDraft: true, canGoBack: true })).toBe('back')
  })

  it('goes back, then leaves the app', () => {
    expect(backAction({ path: '/settings', hasDraft: false, canGoBack: true })).toBe('back')
    expect(backAction({ path: '/', hasDraft: false, canGoBack: false })).toBe('leave')
  })
})
