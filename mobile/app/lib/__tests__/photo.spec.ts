import { describe, expect, it } from 'vitest'
import { loadProblem, photoProblem, sendProblem } from '../photo'

const MB = 1024 * 1024

describe('photoProblem', () => {
  it('lets a photo of 20 MB through', () => {
    expect(photoProblem({ size: 20 * MB })).toBeNull()
  })

  it('stops a heavier photo before it is sent', () => {
    expect(photoProblem({ size: 20 * MB + 1 })).toBe('This photo is over 20 MB.')
  })

  it('stops an empty file', () => {
    expect(photoProblem({ size: 0 })).toBe('This image can’t be read.')
  })
})

describe('sendProblem', () => {
  it('tells the reason given by the server', () => {
    expect(sendProblem({ statusCode: 413, data: { error: 'too_large' } })).toBe(
      'This photo is over 20 MB.'
    )
    expect(sendProblem({ statusCode: 422, data: { error: 'unreadable' } })).toBe(
      'This image can’t be read.'
    )
  })

  it('knows a photo refused before the app reads it', () => {
    expect(sendProblem({ statusCode: 413 })).toBe('This photo is over 20 MB.')
  })

  it('points at the network when nothing answered', () => {
    const text = 'Sofubo can’t be reached. Check the home Wi-Fi or the VPN, then try again.'
    expect(sendProblem(new TypeError('Failed to fetch'))).toBe(text)
    expect(sendProblem(undefined)).toBe(text)
  })

  it('gives the status of any other answer', () => {
    expect(sendProblem({ statusCode: 500, data: 'oops' })).toBe(
      'Photo not sent: the server answered 500.'
    )
  })
})

describe('loadProblem', () => {
  // What `useAsyncData` makes of a failed request: a 500 of its own, around the real error.
  const wrapped = (cause: unknown) => Object.assign(new Error('x', { cause }), { statusCode: 500 })

  it('points at the network when nothing answered', () => {
    expect(loadProblem(wrapped(new TypeError('Failed to fetch')))).toContain('can’t be reached')
  })

  it('gives the status of a failed answer', () => {
    expect(loadProblem(wrapped({ statusCode: 503 }))).toBe('The server answered 503.')
  })
})
