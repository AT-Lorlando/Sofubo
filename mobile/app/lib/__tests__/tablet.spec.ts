import { describe, expect, it } from 'vitest'
import { tabletStatus } from '../tablet'

const now = new Date(2026, 11, 20, 15, 0)
const seenAt = new Date(2026, 11, 20, 14, 5).toISOString()

describe('tabletStatus', () => {
  it('says that the photo is on the tablet', () => {
    expect(tabletStatus({ seenAt, online: true, shown: true }, now)).toEqual({
      text: 'Shown on the tablet',
      level: 'ok',
    })
  })

  it('waits for the next load of the tablet', () => {
    expect(tabletStatus({ seenAt, online: true, shown: false }, now)).toEqual({
      text: 'Waiting for the tablet',
      level: 'waiting',
    })
  })

  it('gives the last sign of life of a tablet that is gone', () => {
    const gone = { seenAt, online: false, shown: true }
    expect(tabletStatus(gone, now)).toEqual({
      text: 'Tablet not seen since 14:05',
      level: 'lost',
    })
    expect(tabletStatus(gone, new Date(2026, 11, 21, 9, 0))?.text).toBe(
      'Tablet not seen since 20 Dec 2026, 14:05'
    )
  })

  it('says when the tablet never came', () => {
    expect(tabletStatus({ seenAt: null, online: false, shown: false }, now)).toEqual({
      text: 'Tablet never seen',
      level: 'lost',
    })
  })

  it('says nothing when the server does not know', () => {
    expect(tabletStatus(undefined, now)).toBeNull()
  })
})
