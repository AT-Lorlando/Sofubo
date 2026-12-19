import { test } from '@japa/runner'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import sharp from 'sharp'
import { photoStore } from '#services/photo_store'
import env from '#start/env'

async function addPhoto(at: string) {
  const jpeg = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#000' } })
    .jpeg()
    .toBuffer()
  return photoStore.save(jpeg, new Date(at))
}

test.group('Display page', (group) => {
  group.each.setup(() => rm(env.get('PHOTOS_DIR')!, { recursive: true, force: true }))

  test('asks the tablet to retry after a server error', async ({ client }) => {
    const dir = env.get('PHOTOS_DIR')!
    await mkdir(dirname(dir), { recursive: true })
    await writeFile(dir, 'not a folder') // readdir → ENOTDIR → 500
    const response = await client.get('/')
    response.assertStatus(500)
    response.assertHeader('refresh', '60')
  })

  test('shows the empty state, refreshes and has no script', async ({ client, assert }) => {
    const response = await client.get('/')
    response.assertStatus(200)
    response.assertTextIncludes('Pas encore de photo')
    response.assertTextIncludes('http-equiv="refresh" content="300"')
    assert.notInclude(response.text(), '<script')
  })

  test('shows the latest photo with its date and time', async ({ client }) => {
    await addPhoto('2026-11-26T10:00:00Z')
    await addPhoto('2026-11-27T13:32:00Z')

    const response = await client.get('/')
    response.assertStatus(200)
    response.assertTextIncludes('vendredi 27 novembre · 14 h 32')
    response.assertTextIncludes('src="/photos/2026-11-27T13-32-00Z.jpg"')
  })

  test('still opens from the former address, with its token', async ({ client }) => {
    const response = await client.get('/?token=former-token')
    response.assertStatus(200)
  })

  test('serves a photo with a long cache', async ({ client, assert }) => {
    const photo = await addPhoto('2026-11-27T13:32:00Z')
    const response = await client.get(`/photos/${photo.name}`)
    response.assertStatus(200)
    assert.include(response.header('content-type'), 'image/jpeg')
    assert.include(response.header('cache-control'), 'max-age=31536000')
  })

  test('answers 404 for unknown or malformed photo names', async ({ client }) => {
    await addPhoto('2026-11-27T13:32:00Z')
    const traversal = await client.get('/photos/..%2F.env')
    traversal.assertStatus(404)
    const missing = await client.get('/photos/2020-01-01T00-00-00Z.jpg')
    missing.assertStatus(404)
    const malformed = await client.get('/photos/inexistant.jpg')
    malformed.assertStatus(404)
  })
})
