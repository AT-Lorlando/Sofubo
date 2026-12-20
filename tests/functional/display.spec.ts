import { test } from '@japa/runner'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { mock } from 'node:test'
import sharp from 'sharp'
import { photoStore } from '#services/photo_store'
import env from '#start/env'

async function addPhoto(at: string, caption: string | null = null) {
  const jpeg = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#000' } })
    .jpeg()
    .toBuffer()
  return photoStore.save(jpeg, caption, new Date(at))
}

function freezeAt(now: string) {
  mock.timers.enable({ apis: ['Date'], now: new Date(now) })
}

test.group('Display page', (group) => {
  group.each.teardown(() => mock.timers.reset())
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

  test('shows the latest photo with its date and time', async ({ client, assert }) => {
    freezeAt('2026-11-27T15:40:00Z')
    await addPhoto('2026-11-26T10:00:00Z')
    await addPhoto('2026-11-27T13:32:00Z')

    const response = await client.get('/')
    response.assertStatus(200)
    response.assertTextIncludes('vendredi 27 novembre · 14 h 32')
    response.assertTextIncludes('src="/photos/2026-11-27T13-32-00Z.jpg"')
    assert.notInclude(response.text(), 'class="caption"')
  })

  test('shows the caption, as text', async ({ client, assert }) => {
    await addPhoto('2026-11-27T13:32:00Z', 'Léa <3 & moi')
    const response = await client.get('/')
    response.assertTextIncludes('Léa &lt;3 &amp; moi')
    assert.notInclude(response.text(), 'Léa <3')
    response.assertTextIncludes('<body class="captioned ">')
  })

  test('makes room for a long caption', async ({ client }) => {
    await addPhoto('2026-11-27T13:32:00Z', 'a'.repeat(46))
    const response = await client.get('/')
    response.assertTextIncludes('<body class="captioned long">')
  })

  test('shows a past photo from time to time, announced as a memory', async ({ client }) => {
    await addPhoto('2026-11-26T10:00:00Z', 'Au marché')
    await addPhoto('2026-11-27T13:32:00Z', 'Aujourd’hui')
    freezeAt('2026-11-27T16:01:00Z')
    // Back after a long absence: the photo it has never shown comes first.
    const first = await client.get('/')
    first.assertTextIncludes('src="/photos/2026-11-27T13-32-00Z.jpg"')

    const response = await client.get('/')
    response.assertTextIncludes('<div class="date">Souvenir · jeudi 26 novembre</div>')
    response.assertTextIncludes('Au marché')
    response.assertTextIncludes('src="/photos/2026-11-26T10-00-00Z.jpg"')
    response.assertTextIncludes('http-equiv="refresh" content="300"')
  })

  test('still works when the visit cannot be recorded', async ({ client }) => {
    await addPhoto('2026-11-27T13:32:00Z')
    await mkdir(`${env.get('PHOTOS_DIR')}/tablet-seen`)
    const response = await client.get('/')
    response.assertStatus(200)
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
