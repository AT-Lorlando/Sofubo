import { describe, expect, it } from 'vitest'
import { apiUrl, isAbsoluteHttpUrl } from '../api'

describe('apiUrl', () => {
  it('joins the web proxy prefix and a path', () => {
    expect(apiUrl('/api', '/health')).toBe('/api/health')
  })

  it('joins a full backend URL without doubling slashes', () => {
    expect(apiUrl('https://api.app.home.arpa/', 'health')).toBe('https://api.app.home.arpa/health')
  })
})

describe('isAbsoluteHttpUrl', () => {
  it('accepts http and https URLs', () => {
    expect(isAbsoluteHttpUrl('https://api.app.home.arpa')).toBe(true)
    expect(isAbsoluteHttpUrl('http://192.0.2.10:3333')).toBe(true)
  })

  it('refuses the web proxy prefix and empty values', () => {
    expect(isAbsoluteHttpUrl('/api')).toBe(false)
    expect(isAbsoluteHttpUrl('')).toBe(false)
  })
})
