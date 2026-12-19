import { test } from '@japa/runner'
import { isAllowedHost, isAllowedOrigin } from '#services/network'

test.group('isAllowedHost', () => {
  test('accepts {$self}')
    .with(['192.0.2.10:11200', '127.0.0.1', '[::1]:11200', 'localhost:3333', 'sofubo.home.arpa'])
    .run(({ assert }, host) => {
      assert.isTrue(isAllowedHost(host))
    })

  test('refuses {$self}')
    .with(['evil.com', 'home.arpa.evil.com', 'evilhome.arpa', '192.0.2.10.evil.com', ''])
    .run(({ assert }, host) => {
      assert.isFalse(isAllowedHost(host))
    })

  test('refuses a missing host', ({ assert }) => {
    assert.isFalse(isAllowedHost(undefined))
  })
})

test.group('isAllowedOrigin', () => {
  const host = '192.0.2.10:11200'

  test('accepts a request without origin', ({ assert }) => {
    assert.isTrue(isAllowedOrigin(undefined, host))
  })

  test('accepts {$self}')
    .with(['http://192.0.2.10:11200', 'http://localhost', 'http://localhost:3000'])
    .run(({ assert }, origin) => {
      assert.isTrue(isAllowedOrigin(origin, host))
    })

  test('refuses {$self}')
    .with(['https://evil.com', 'http://192.0.2.10:10300', 'https://localhost.evil.com', 'null', ''])
    .run(({ assert }, origin) => {
      assert.isFalse(isAllowedOrigin(origin, host))
    })
})
