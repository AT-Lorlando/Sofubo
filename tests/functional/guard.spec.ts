import { test } from '@japa/runner'
import { rm } from 'node:fs/promises'
import { photoStore } from '#services/photo_store'
import env from '#start/env'
import { jpeg, leftovers } from '#tests/helpers'

test.group('Network guard', (group) => {
  group.each.setup(() => rm(env.get('PHOTOS_DIR')!, { recursive: true, force: true }))

  test('refuses an unknown host name, and asks the tablet to retry', async ({ client }) => {
    const response = await client.get('/').header('host', 'evil.com')
    response.assertStatus(403)
    response.assertHeader('refresh', '60')
  })

  test('refuses a photo sent by another web page, and keeps no file', async ({
    client,
    assert,
  }) => {
    const before = await leftovers()
    for (const origin of ['https://evil.com', 'null']) {
      const response = await client
        .post('/admin/photos')
        .header('origin', origin)
        .file('photo', await jpeg(100, 100), { filename: 'a.jpg' })
        .redirects(0)
      response.assertStatus(403)
    }
    assert.isNull(await photoStore.latest())
    assert.deepEqual(await leftovers(), before)
  })

  test('forbids framing and content sniffing', async ({ client }) => {
    const response = await client.get('/admin')
    response.assertHeader('x-frame-options', 'DENY')
    response.assertHeader('x-content-type-options', 'nosniff')
  })
})
