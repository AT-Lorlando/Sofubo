import { test } from '@japa/runner'
import { rm } from 'node:fs/promises'
import sharp from 'sharp'
import { photoStore } from '#services/photo_store'
import env from '#start/env'
import { jpeg, leftovers } from '#tests/helpers'

const APP_ORIGIN = 'http://localhost'

test.group('App API', (group) => {
  group.each.setup(() => rm(env.get('PHOTOS_DIR')!, { recursive: true, force: true }))

  test('gives no photo when there is none', async ({ client }) => {
    const response = await client.get('/api/photo')
    response.assertStatus(200)
    response.assertBody({ photo: null, tablet: { seenAt: null, online: false, shown: false } })
  })

  test('gives the latest photo', async ({ client }) => {
    await photoStore.save(await jpeg(40, 30), null, new Date('2026-11-26T10:00:00Z'))
    await photoStore.save(await jpeg(40, 30), null, new Date('2026-11-27T13:32:00Z'))
    const response = await client.get('/api/photo')
    response.assertBodyContains({
      photo: {
        name: '2026-11-27T13-32-00Z.jpg',
        url: '/photos/2026-11-27T13-32-00Z.jpg',
        takenAt: '2026-11-27T13:32:00.000Z',
        caption: null,
      },
    })
  })

  test('stores the caption sent with the photo', async ({ client }) => {
    const response = await client
      .post('/api/photos')
      .file('photo', await jpeg(40, 30), { filename: 'a.jpg' })
      .field('caption', '  Au marché\navec Léa ')
    response.assertStatus(201)
    response.assertBodyContains({ photo: { caption: 'Au marché avec Léa' } })
    const latest = await client.get('/api/photo')
    latest.assertBodyContains({ photo: { caption: 'Au marché avec Léa' } })
  })

  test('tells when the tablet has loaded the latest photo', async ({ client, assert }) => {
    await photoStore.save(await jpeg(40, 30), null, new Date(Date.now() - 60_000))
    const before = await client.get('/api/photo')
    before.assertBodyContains({ tablet: { seenAt: null, online: false, shown: false } })

    // The app and the admin page are not the tablet.
    await client.get('/admin')
    const still = await client.get('/api/photo')
    still.assertBodyContains({ tablet: { seenAt: null } })

    await client.get('/')
    const after = await client.get('/api/photo')
    after.assertBodyContains({ tablet: { online: true, shown: true } })
    assert.closeTo(Date.parse(after.body().tablet.seenAt), Date.now(), 5_000)

    await photoStore.save(await jpeg(40, 30), null)
    const next = await client.get('/api/photo')
    next.assertBodyContains({ tablet: { online: true, shown: false } })
  })

  test('stores a photo sent by the app and returns it', async ({ client, assert }) => {
    const before = await leftovers()
    const response = await client
      .post('/api/photos')
      .header('origin', APP_ORIGIN)
      .file('photo', await jpeg(3000, 2000), { filename: 'IMG_0001.jpg' })

    response.assertStatus(201)
    const latest = await photoStore.latest()
    assert.equal(response.body().photo.name, latest!.name)
    const meta = await sharp(photoStore.path(latest!.name)!).metadata()
    assert.equal(meta.width, 1280)
    assert.deepEqual(await leftovers(), before)
  })

  test('says why a photo is refused', async ({ client, assert }) => {
    const tooLarge = await client
      .post('/api/photos')
      .file('photo', Buffer.alloc(21 * 1024 * 1024), { filename: 'big.jpg' })
    tooLarge.assertStatus(413)
    tooLarge.assertBody({ error: 'too_large' })

    const unreadable = await client
      .post('/api/photos')
      .file('photo', Buffer.from('not an image'), { filename: 'x.jpg' })
    unreadable.assertStatus(422)
    unreadable.assertBody({ error: 'unreadable' })

    const missing = await client.post('/api/photos').field('nothing', '1')
    missing.assertStatus(422)
    missing.assertBody({ error: 'missing' })

    assert.isNull(await photoStore.latest())
  })

  test('lets the app read the answers, and no other page', async ({ client, assert }) => {
    const app = await client.get('/api/photo').header('origin', APP_ORIGIN)
    app.assertHeader('access-control-allow-origin', APP_ORIGIN)
    assert.isUndefined(app.header('access-control-allow-credentials'))

    const other = await client.get('/api/photo').header('origin', 'https://evil.com')
    assert.isUndefined(other.header('access-control-allow-origin'))
  })

  test('answers the preflight of the app', async ({ client }) => {
    const response = await client
      .options('/api/photos')
      .header('origin', APP_ORIGIN)
      .header('access-control-request-method', 'POST')
    response.assertStatus(204)
    response.assertHeader('access-control-allow-origin', APP_ORIGIN)
  })
})
