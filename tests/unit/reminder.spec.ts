import { test } from '@japa/runner'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Reminder, reminderDue } from '#services/reminder'
import type { PushNotification, PushOutcome } from '#services/push_notifier'

const at = (iso: string) => new Date(iso)

test.group('reminderDue', () => {
  test('waits for 18:00, Paris time, winter and summer', ({ assert }) => {
    assert.isFalse(reminderDue(at('2026-12-26T16:59:59Z'), null, null))
    assert.isTrue(reminderDue(at('2026-12-26T17:00:00Z'), null, null))
    assert.isFalse(reminderDue(at('2026-07-01T15:59:00Z'), null, null))
    assert.isTrue(reminderDue(at('2026-07-01T16:00:00Z'), null, null))
  })

  test('says nothing once a photo left today, in Paris', ({ assert }) => {
    const evening = at('2026-12-26T19:00:00Z')
    assert.isFalse(reminderDue(evening, at('2026-12-26T08:00:00Z'), null))
    // 00:30 in Paris is already today.
    assert.isFalse(reminderDue(evening, at('2026-12-25T23:30:00Z'), null))
    assert.isTrue(reminderDue(evening, at('2026-12-25T22:30:00Z'), null))
  })

  test('reminds once a day, until midnight', ({ assert }) => {
    assert.isFalse(reminderDue(at('2026-12-26T22:59:00Z'), null, '2026-12-26'))
    assert.isTrue(reminderDue(at('2026-12-26T22:59:00Z'), null, '2026-12-25'))
    assert.isFalse(reminderDue(at('2026-12-26T23:01:00Z'), null, '2026-12-25'))
  })
})

test.group('Reminder', (group) => {
  let dir: string
  group.each.setup(async () => {
    dir = await mkdtemp(join(tmpdir(), 'sofubo-'))
    return () => rm(dir, { recursive: true, force: true })
  })

  function setup(outcomes: PushOutcome[], latest: Date | null = null) {
    const sent: PushNotification[] = []
    const notifier = {
      async notify(n: PushNotification) {
        sent.push(n)
        return outcomes.shift() ?? { status: 'sent' as const, devices: 1 }
      },
    }
    const store = { latest: async () => latest && { takenAt: latest } }
    return { sent, make: () => new Reminder(store, notifier, dir) }
  }

  test('notifies at 18:00, once, even after a restart', async ({ assert }) => {
    const { sent, make } = setup([])
    assert.equal(await make().check(at('2026-12-26T16:30:00Z')), 'not_due')
    assert.equal(await make().check(at('2026-12-26T17:00:30Z')), 'sent')
    assert.equal(await make().check(at('2026-12-26T17:01:30Z')), 'not_due')
    assert.lengthOf(sent, 1)
    assert.deepEqual(sent[0], {
      kind: 'reminder.daily',
      title: 'No photo sent today',
      text: 'Take one for the tablet before the evening ends.',
      url: '/',
      tag: 'reminder',
    })
    assert.equal(await make().check(at('2026-12-27T17:00:30Z')), 'sent')
  })

  test('says nothing when a photo left today', async ({ assert }) => {
    const { sent, make } = setup([], at('2026-12-26T09:00:00Z'))
    assert.equal(await make().check(at('2026-12-26T17:00:30Z')), 'not_due')
    assert.lengthOf(sent, 0)
  })

  test('tries again 10 minutes after Koya failed', async ({ assert }) => {
    const { sent, make } = setup([{ status: 'failed', reason: 'ECONNREFUSED' }])
    const reminder = make()
    assert.equal(await reminder.check(at('2026-12-26T17:00:00Z')), 'failed')
    assert.equal(await reminder.check(at('2026-12-26T17:09:59Z')), 'waiting')
    assert.equal(await reminder.check(at('2026-12-26T17:10:00Z')), 'sent')
    assert.lengthOf(sent, 2)
  })

  test('sends nothing, and records nothing, while Koya is not set up', async ({ assert }) => {
    const { make } = setup([{ status: 'skipped', missing: ['PUSH_URL'] }])
    assert.equal(await make().check(at('2026-12-26T17:00:00Z')), 'skipped')
    assert.equal(await make().check(at('2026-12-26T17:01:00Z')), 'sent')
  })

  test('reminds once, even when the day cannot be written down', async ({ assert }) => {
    const { sent } = setup([])
    const notifier = {
      async notify(n: PushNotification) {
        sent.push(n)
        return { status: 'sent' as const, devices: 1 }
      },
    }
    // A file where the folder should be: every write fails.
    const blocked = join(dir, 'blocked')
    await writeFile(blocked, '')
    const reminder = new Reminder({ latest: async () => null }, notifier, blocked)
    await reminder.check(at('2026-12-26T17:00:00Z'))
    await reminder.check(at('2026-12-26T17:01:00Z'))
    assert.lengthOf(sent, 1)
  })

  test('never throws', async ({ assert }) => {
    const notifier = { notify: async () => ({ status: 'sent' as const, devices: 1 }) }
    const store = {
      latest: async () => {
        throw new Error('disk')
      },
    }
    assert.equal(
      await new Reminder(store, notifier, dir).check(at('2026-12-26T17:00:00Z')),
      'error'
    )
  })
})
