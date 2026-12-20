import { test } from '@japa/runner'
import { mkdtemp, readFile, readdir, rm, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PhotoStore } from '#services/photo_store'

test.group('PhotoStore', (group) => {
  let root: string

  group.each.setup(async () => {
    root = await mkdtemp(join(tmpdir(), 'sofubo-'))
    return () => rm(root, { recursive: true, force: true })
  })

  test('latest() is null when the folder does not exist', async ({ assert }) => {
    assert.isNull(await new PhotoStore(join(root, 'missing')).latest())
  })

  test('latest() is null when the folder is empty', async ({ assert }) => {
    await mkdir(join(root, 'photos'))
    assert.isNull(await new PhotoStore(join(root, 'photos')).latest())
  })

  test('save() creates the folder and writes the photo under its timestamp', async ({ assert }) => {
    const store = new PhotoStore(join(root, 'photos'))
    const at = new Date('2026-11-27T13:32:05Z')
    const photo = await store.save(Buffer.from('jpeg'), null, at)

    assert.deepEqual(photo, { name: '2026-11-27T13-32-05Z.jpg', takenAt: at, caption: null })
    const content = await readFile(join(root, 'photos', '2026-11-27T13-32-05Z.jpg'), 'utf8')
    assert.equal(content, 'jpeg')
  })

  test('latest() returns the most recent photo and ignores other files', async ({ assert }) => {
    const store = new PhotoStore(join(root, 'photos'))
    await store.save(Buffer.from('b'), null, new Date('2026-11-27T08:00:00Z'))
    await store.save(Buffer.from('c'), null, new Date('2026-11-28T09:00:00Z'))
    await store.save(Buffer.from('a'), null, new Date('2026-11-26T20:00:00Z'))
    await writeFile(join(root, 'photos', 'notes.txt'), 'x')

    const latest = await store.latest()
    assert.equal(latest?.name, '2026-11-28T09-00-00Z.jpg')
    assert.equal(latest?.takenAt.toISOString(), '2026-11-28T09:00:00.000Z')
  })

  test('keeps the caption next to its photo', async ({ assert }) => {
    const store = new PhotoStore(join(root, 'photos'))
    await store.save(Buffer.from('a'), 'Au marché avec Léa', new Date('2026-11-27T08:00:00Z'))
    const captioned = await store.latest()
    assert.equal(captioned?.caption, 'Au marché avec Léa')
    await store.save(Buffer.from('b'), null, new Date('2026-11-28T08:00:00Z'))
    const bare = await store.latest()
    assert.isNull(bare!.caption)
  })

  test('never gives a photo the caption of the one it replaces', async ({ assert }) => {
    const store = new PhotoStore(join(root, 'photos'))
    const at = new Date('2026-11-27T08:00:00Z')
    await store.save(Buffer.from('a'), 'Au marché', at)
    await store.save(Buffer.from('b'), null, at)
    const latest = await store.latest()
    assert.isNull(latest!.caption)
  })

  test('list() gives every photo, the most recent first', async ({ assert }) => {
    const store = new PhotoStore(join(root, 'photos'))
    assert.deepEqual(await store.list(), [])
    for (const day of ['27', '29', '28']) {
      await store.save(Buffer.from('x'), 'x', new Date(`2026-11-${day}T08:00:00Z`))
    }
    const photos = await store.list()
    assert.deepEqual(
      photos.map((photo) => photo.name),
      ['29', '28', '27'].map((day) => `2026-11-${day}T08-00-00Z.jpg`)
    )
  })

  test('delete() removes the photo and its caption, and nothing else', async ({ assert }) => {
    const dir = join(root, 'photos')
    const store = new PhotoStore(dir)
    await store.save(Buffer.from('a'), 'Au marché', new Date('2026-11-27T08:00:00Z'))
    await store.save(Buffer.from('b'), 'Léa', new Date('2026-11-28T08:00:00Z'))

    assert.isTrue(await store.delete('2026-11-27T08-00-00Z.jpg'))
    const left = await readdir(dir)
    assert.sameMembers(left, ['2026-11-28T08-00-00Z.jpg', '2026-11-28T08-00-00Z.txt'])

    // Already gone: nothing to complain about.
    assert.isTrue(await store.delete('2026-11-27T08-00-00Z.jpg'))
  })

  test('delete() refuses what is not a photo', async ({ assert }) => {
    const dir = join(root, 'photos')
    await mkdir(dir)
    await writeFile(join(dir, 'tablet-seen'), '{}')
    await writeFile(join(root, 'secret.jpg'), 'x')
    const store = new PhotoStore(dir)
    for (const name of ['tablet-seen', '../secret.jpg', '']) {
      assert.isFalse(await store.delete(name))
    }
    assert.sameMembers(await readdir(root), ['photos', 'secret.jpg'])
    assert.sameMembers(await readdir(dir), ['tablet-seen'])
  })

  test('path() accepts only photo names', ({ assert }) => {
    const store = new PhotoStore(join(root, 'photos'))
    assert.equal(
      store.path('2026-11-27T13-32-05Z.jpg'),
      join(root, 'photos', '2026-11-27T13-32-05Z.jpg')
    )
    assert.isNull(store.path('../x'))
    assert.isNull(store.path('a.jpg'))
  })
})
