import { test } from '@japa/runner'
import type { ApiResponse } from '@japa/api-client'
import { rm } from 'node:fs/promises'
import sharp from 'sharp'
import { photoStore } from '#services/photo_store'
import env from '#start/env'
import { jpeg, leftovers } from '#tests/helpers'

function assertRedirect(response: ApiResponse, location: string) {
  response.assertStatus(302)
  response.assertHeader('location', location)
}

test.group('Admin', (group) => {
  group.each.setup(() => rm(env.get('PHOTOS_DIR')!, { recursive: true, force: true }))

  test('shows the upload form and the empty state, without login', async ({ client }) => {
    const response = await client.get('/admin')
    response.assertStatus(200)
    response.assertTextIncludes('type="file"')
    response.assertTextIncludes('Pas encore de photo')
  })

  test('shows the current photo and its date', async ({ client }) => {
    await photoStore.save(await jpeg(40, 30), null, new Date('2026-11-27T13:32:00Z'))
    const response = await client.get('/admin')
    response.assertTextIncludes('vendredi 27 novembre · 14 h 32')
    response.assertTextIncludes('src="/photos/2026-11-27T13-32-00Z.jpg"')
  })

  test('uploads a photo, resized for the tablet', async ({ client, assert }) => {
    const response = await client
      .post('/admin/photos')
      .file('photo', await jpeg(3000, 2000), { filename: 'IMG_0001.jpg' })
      .redirects(0)

    assertRedirect(response, '/admin?sent=1')
    const latest = await photoStore.latest()
    assert.exists(latest)
    const meta = await sharp(photoStore.path(latest!.name)!).metadata()
    assert.equal(meta.width, 1280)
  })

  test('takes a caption, and shows it', async ({ client, assert }) => {
    const form = await client.get('/admin')
    form.assertTextIncludes('name="caption"')
    await client
      .post('/admin/photos')
      .file('photo', await jpeg(40, 30), { filename: 'a.jpg' })
      .field('caption', 'Léa <3 le marché')
      .redirects(0)
    const response = await client.get('/admin')
    response.assertTextIncludes('Léa &lt;3 le marché')
    assert.notInclude(response.text(), 'Léa <3')
  })

  test('lists every photo, the one on the tablet first', async ({ client, assert }) => {
    await photoStore.save(await jpeg(40, 30), 'Au marché', new Date('2026-11-26T10:00:00Z'))
    await photoStore.save(await jpeg(40, 30), null, new Date('2026-11-27T13:32:00Z'))
    const response = await client.get('/admin')
    const [, current, past] = response.text().split('<h2>')
    assert.include(current, 'src="/photos/2026-11-27T13-32-00Z.jpg"')
    assert.include(current, 'action="/admin/photos/2026-11-27T13-32-00Z.jpg/delete"')
    assert.include(past, 'src="/photos/2026-11-26T10-00-00Z.jpg"')
    assert.include(past, 'jeudi 26 novembre · 11 h 00')
    assert.include(past, 'Au marché')
    assert.include(past, 'action="/admin/photos/2026-11-26T10-00-00Z.jpg/delete"')
  })

  test('deletes a photo, which leaves the tablet too', async ({ client, assert }) => {
    await photoStore.save(await jpeg(40, 30), null, new Date('2026-11-26T10:00:00Z'))
    await photoStore.save(await jpeg(40, 30), 'Raté', new Date('2026-11-27T13:32:00Z'))
    const response = await client.post('/admin/photos/2026-11-27T13-32-00Z.jpg/delete').redirects(0)
    assertRedirect(response, '/admin?deleted=1')

    const tablet = await client.get('/')
    tablet.assertTextIncludes('src="/photos/2026-11-26T10-00-00Z.jpg"')
    assert.notInclude(tablet.text(), 'Raté')
    const photo = await client.get('/photos/2026-11-27T13-32-00Z.jpg')
    photo.assertStatus(404)
  })

  test('deletes nothing for another site, a link, or a name that is not a photo', async ({
    client,
    assert,
  }) => {
    const { name } = await photoStore.save(await jpeg(40, 30), null)
    const url = `/admin/photos/${name}/delete`
    const foreign = await client.post(url).header('origin', 'https://evil.com').redirects(0)
    foreign.assertStatus(403)
    const link = await client.get(url)
    link.assertStatus(404)
    const other = await client.post('/admin/photos/tablet-seen/delete').redirects(0)
    other.assertStatus(404)
    assert.exists(await photoStore.latest())
  })

  test('accepts the form of its own page', async ({ client, assert }) => {
    const response = await client
      .post('/admin/photos')
      .header('host', 'sofubo.home.arpa')
      .header('origin', 'https://sofubo.home.arpa')
      .file('photo', await jpeg(40, 30), { filename: 'a.jpg' })
      .redirects(0)
    assertRedirect(response, '/admin?sent=1')
    assert.exists(await photoStore.latest())
  })

  test('deletes the uploaded original from the temp folder', async ({ client, assert }) => {
    const before = await leftovers()
    for (const content of [await jpeg(300, 200), Buffer.from('not an image')]) {
      await client.post('/admin/photos').file('photo', content, { filename: 'a.jpg' }).redirects(0)
    }
    assert.deepEqual(await leftovers(), before)
  })

  test('explains when the photo is over 20 MB', async ({ client, assert }) => {
    const response = await client
      .post('/admin/photos')
      .file('photo', Buffer.alloc(21 * 1024 * 1024), { filename: 'big.jpg' })
      .redirects(0)
    assertRedirect(response, '/admin?error=too_large')
    assert.isNull(await photoStore.latest())
  })

  test('rejects a file that is not an image', async ({ client, assert }) => {
    const response = await client
      .post('/admin/photos')
      .file('photo', Buffer.from('not an image'), { filename: 'x.jpg' })
      .redirects(0)
    assertRedirect(response, '/admin?error=unreadable')
    assert.isNull(await photoStore.latest())
  })

  test('asks for a file when none is sent', async ({ client }) => {
    const response = await client.post('/admin/photos').field('nothing', '1').redirects(0)
    assertRedirect(response, '/admin?error=missing')
  })

  test('tells the result of the upload', async ({ client, assert }) => {
    const sent = await client.get('/admin?sent=1')
    sent.assertTextIncludes('Photo envoyée')
    const deleted = await client.get('/admin?deleted=1')
    deleted.assertTextIncludes('Photo supprimée')
    const tooLarge = await client.get('/admin?error=too_large')
    tooLarge.assertTextIncludes('Photo trop lourde (20 Mo maximum)')
    const unreadable = await client.get('/admin?error=unreadable')
    unreadable.assertTextIncludes('Image illisible')
    const unknown = await client.get('/admin?error=toString')
    unknown.assertStatus(200)
    assert.notInclude(unknown.text(), 'role="alert"')
  })
})
