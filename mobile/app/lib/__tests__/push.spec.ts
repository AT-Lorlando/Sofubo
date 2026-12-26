import { describe, expect, it } from 'vitest'
import { pushStatus, testResult } from '../push'

const state = { supported: true, notifications: true, registered: true, error: null }

describe('pushStatus', () => {
  it('waits for the first registration', () => {
    expect(pushStatus(null)).toEqual({ ok: true, text: 'Registering this phone…' })
  })

  it('says the phone gets the reminder', () => {
    expect(pushStatus(state)).toEqual({ ok: true, text: 'This phone gets the daily reminder.' })
  })

  it('says why the relay does not know the phone', () => {
    expect(pushStatus({ ...state, registered: false, error: 'the relay answered 404' })).toEqual({
      ok: false,
      text: 'This phone is not registered: the relay answered 404. Restart Sofubo to try again.',
    })
  })

  it('says how to allow blocked notifications', () => {
    expect(pushStatus({ ...state, notifications: false }).text).toBe(
      'Notifications are blocked: allow them for Sofubo in the Android settings, then restart Sofubo.'
    )
  })
})

describe('testResult', () => {
  it('names what the server lacks', () => {
    expect(testResult({ status: 'skipped', missing: ['PUSH_URL', 'PUSH_TOKEN'] })).toEqual({
      ok: false,
      text: 'Nothing sent: the server has no PUSH_URL and no PUSH_TOKEN.',
    })
  })

  it('says when Koya refused it', () => {
    expect(testResult({ status: 'failed', reason: 'HTTP 401' }).text).toBe(
      'Koya did not take the notification: HTTP 401.'
    )
  })

  it('counts the phones reached', () => {
    expect(testResult({ status: 'sent', devices: 0 })).toEqual({
      ok: false,
      text: 'Koya has no registered phone for Sofubo.',
    })
    expect(testResult({ status: 'sent', devices: 2 })).toEqual({
      ok: true,
      text: 'Sent to 2 phones.',
    })
  })
})
