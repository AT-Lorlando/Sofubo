import { test } from '@japa/runner'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { TabletLog } from '#services/tablet'

const PHOTO = '2026-12-20T09-00-00Z.jpg'
const at = (time: string) => new Date(`2026-12-20T${time}Z`)

test.group('TabletLog', (group) => {
  let root: string

  group.each.setup(async () => {
    root = await mkdtemp(join(tmpdir(), 'sofubo-'))
    return () => rm(root, { recursive: true, force: true })
  })

  test('has never seen the tablet at first', async ({ assert }) => {
    const log = new TabletLog(join(root, 'missing'))
    assert.isNull(await log.last())
    assert.deepEqual(await log.state(PHOTO, at('12:00:00')), {
      seenAt: null,
      online: false,
      shown: false,
    })
  })

  test('remembers the last visit, after a restart too', async ({ assert }) => {
    const dir = join(root, 'photos')
    await new TabletLog(dir).seen(null, at('11:50:00'))
    await new TabletLog(dir).seen(PHOTO, at('11:55:00'))
    assert.deepEqual(await new TabletLog(dir).last(), { at: at('11:55:00'), photo: PHOTO })
    const state = await new TabletLog(dir).state(PHOTO, at('12:00:00'))
    assert.deepEqual(state, { seenAt: at('11:55:00'), online: true, shown: true })
  })

  test('is offline after 12 minutes without a visit', async ({ assert }) => {
    const log = new TabletLog(root)
    await log.seen(PHOTO, at('11:55:00'))
    const inTime = await log.state(PHOTO, at('12:07:00'))
    assert.isTrue(inTime.online)
    const late = await log.state(PHOTO, at('12:07:01'))
    assert.isFalse(late.online)
  })

  test('has not shown a photo that arrived after its last visit', async ({ assert }) => {
    const log = new TabletLog(root)
    for (const displayed of [null, '2026-12-19T09-00-00Z.jpg']) {
      await log.seen(displayed, at('09:00:00'))
      const state = await log.state(PHOTO, at('09:00:30'))
      assert.isTrue(state.online)
      assert.isFalse(state.shown)
    }
  })

  test('has nothing to show without a photo', async ({ assert }) => {
    const log = new TabletLog(root)
    await log.seen(null, at('11:55:00'))
    const state = await log.state(undefined, at('12:00:00'))
    assert.isFalse(state.shown)
  })

  test('starts again from an unreadable file', async ({ assert }) => {
    for (const content of ['garbage', '{}', 'null', '{"at":"x","photo":"a.jpg"}']) {
      await writeFile(join(root, 'tablet-seen'), content)
      assert.isNull(await new TabletLog(root).last())
    }
  })
})
