import { test } from '@japa/runner'
import { PushNotifier } from '#services/push_notifier'
import env from '#start/env'
import { fakeRelay } from '#tests/helpers'

const message = { kind: 'test', title: 'T'.repeat(100), text: 'Hello', url: '/', tag: 'test' }

test.group('PushNotifier', (group) => {
  group.each.teardown(() => {
    env.set('PUSH_URL', '')
    env.set('PUSH_TOKEN', '')
  })

  test('sends nothing without the relay address and token', async ({ assert }) => {
    const notifier = new PushNotifier()
    assert.deepEqual(notifier.missing(), ['PUSH_URL', 'PUSH_TOKEN'])
    assert.deepEqual(await notifier.notify(message), {
      status: 'skipped',
      missing: ['PUSH_URL', 'PUSH_TOKEN'],
    })
  })

  test('posts to the relay with its token, the title cut to 80 characters', async ({ assert }) => {
    const relay = await fakeRelay()
    env.set('PUSH_URL', relay.url)
    env.set('PUSH_TOKEN', 'secret-token')
    try {
      assert.deepEqual(await new PushNotifier().notify(message), { status: 'sent', devices: 1 })
      assert.equal(relay.requests[0].authorization, 'Bearer secret-token')
      assert.lengthOf(relay.requests[0].body.title, 80)
      assert.include(relay.requests[0].body, { text: 'Hello', url: '/', tag: 'test' })
    } finally {
      await relay.close()
    }
  })

  test('says the relay was too slow', async ({ assert }) => {
    const { createServer } = await import('node:http')
    const silent = createServer(() => {})
    await new Promise<void>((ok) => silent.listen(0, '127.0.0.1', ok))
    env.set('PUSH_URL', `http://127.0.0.1:${(silent.address() as { port: number }).port}/`)
    env.set('PUSH_TOKEN', 'secret-token')
    try {
      assert.deepEqual(await new PushNotifier(50).notify(message), {
        status: 'failed',
        reason: 'TimeoutError',
      })
    } finally {
      silent.closeAllConnections()
      await new Promise((ok) => silent.close(ok))
    }
  })

  test('says why the relay did not take it', async ({ assert }) => {
    const relay = await fakeRelay(401, { ok: false, code: 'invalid_token' })
    env.set('PUSH_URL', relay.url)
    env.set('PUSH_TOKEN', 'wrong')
    try {
      assert.deepEqual(await new PushNotifier().notify(message), {
        status: 'failed',
        reason: 'HTTP 401',
      })
    } finally {
      await relay.close()
    }
    env.set('PUSH_URL', relay.url)
    const gone = await new PushNotifier().notify(message)
    assert.deepEqual(gone, { status: 'failed', reason: 'ECONNREFUSED' })
  })
})
