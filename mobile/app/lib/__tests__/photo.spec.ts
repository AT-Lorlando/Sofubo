import { describe, expect, it } from 'vitest'
import { photoProblem, sendProblem } from '../photo'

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
