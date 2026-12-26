import { test } from '@japa/runner'
import env from '#start/env'
import { fakeRelay } from '#tests/helpers'

test.group('Notifications API', (group) => {
  group.each.teardown(() => {
    env.set('PUSH_URL', '')
    env.set('PUSH_TOKEN', '')
  })

  test('tells what the server lacks to notify, and when', async ({ client }) => {
    const response = await client.get('/api/notifications')
    response.assertStatus(200)
    response.assertBody({ missing: ['PUSH_URL', 'PUSH_TOKEN'], reminderAt: '18:00' })
  })

  test('sends a test notification from the app', async ({ client, assert }) => {
    const skipped = await client
      .post('/api/notifications/test')
      .header('origin', 'http://localhost')
    skipped.assertBody({ status: 'skipped', missing: ['PUSH_URL', 'PUSH_TOKEN'] })

    const relay = await fakeRelay()
    env.set('PUSH_URL', relay.url)
    env.set('PUSH_TOKEN', 'secret-token')
    try {
      const sent = await client.post('/api/notifications/test').header('origin', 'http://localhost')
      sent.assertBody({ status: 'sent', devices: 1 })
      assert.include(relay.requests[0].body, { title: 'Sofubo', url: '/settings', tag: 'test' })
    } finally {
      await relay.close()
    }
  })

  test('sends no test for another site', async ({ client }) => {
    const response = await client
      .post('/api/notifications/test')
      .header('origin', 'https://evil.com')
    response.assertStatus(403)
  })
})
