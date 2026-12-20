import { test } from '@japa/runner'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { TabletLog } from '#services/tablet'

const takenAt = new Date('2026-12-20T09:00:00Z')
const at = (time: string) => new Date(`2026-12-20T${time}Z`)

test.group('TabletLog', (group) => {
  let root: string

  group.each.setup(async () => {
    root = await mkdtemp(join(tmpdir(), 'sofubo-'))
    return () => rm(root, { recursive: true, force: true })
  })

  test('has never seen the tablet at first', async ({ assert }) => {
    const log = new TabletLog(join(root, 'missing'))
    assert.deepEqual(await log.state(takenAt, at('12:00:00')), {
      seenAt: null,
      online: false,
      shown: false,
    })
  })

  test('remembers the last visit, after a restart too', async ({ assert }) => {
    await new TabletLog(join(root, 'photos')).seen(at('11:50:00'))
    await new TabletLog(join(root, 'photos')).seen(at('11:55:00'))
    const state = await new TabletLog(join(root, 'photos')).state(takenAt, at('12:00:00'))
    assert.deepEqual(state, { seenAt: at('11:55:00'), online: true, shown: true })
  })

  test('is offline after 12 minutes without a visit', async ({ assert }) => {
    const log = new TabletLog(root)
    await log.seen(at('11:55:00'))
    const inTime = await log.state(takenAt, at('12:07:00'))
    assert.isTrue(inTime.online)
    const late = await log.state(takenAt, at('12:07:01'))
    assert.isFalse(late.online)
  })

  test('has not shown a photo sent after its last visit', async ({ assert }) => {
    const log = new TabletLog(root)
    await log.seen(at('08:58:00'))
    const state = await log.state(takenAt, at('09:00:30'))
    assert.isTrue(state.online)
    assert.isFalse(state.shown)
  })

  test('starts again from an unreadable file', async ({ assert }) => {
    await writeFile(join(root, 'tablet-seen'), 'garbage')
    const state = await new TabletLog(root).state(takenAt, at('12:00:00'))
    assert.isNull(state.seenAt)
  })
})
