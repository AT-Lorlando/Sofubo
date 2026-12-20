import { test } from '@japa/runner'
import { photoToShow } from '#services/memory'

const photo = (at: string) => ({ name: at, takenAt: new Date(at) })
const today = photo('2026-12-20T09:00:00Z')
const past = [photo('2026-12-19T11:00:00Z'), photo('2026-12-18T18:00:00Z')]
const photos = [today, ...past]
const at = (time: string) => new Date(`2026-12-20T${time}Z`)

test.group('photoToShow', () => {
  test('is nothing without a photo', ({ assert }) => {
    assert.isNull(photoToShow([], at('12:00:00'), today.name))
  })

  test('shows the latest photo most of the time', ({ assert }) => {
    for (const time of ['12:05:00', '12:17:00', '12:29:59', '12:35:00', '12:59:59']) {
      assert.deepEqual(photoToShow(photos, at(time), today.name), { photo: today, memory: false })
    }
  })

  test('shows a past photo for 5 minutes every half hour', ({ assert }) => {
    for (const time of ['12:00:00', '12:04:59', '12:30:00', '12:34:59']) {
      const shown = photoToShow(photos, at(time), today.name)!
      assert.isTrue(shown.memory)
      assert.include(past, shown.photo)
    }
  })

  test('goes through every past photo in turn', ({ assert }) => {
    const shown = ['12:00:00', '12:30:00', '13:00:00'].map((time) =>
      photoToShow(photos, at(time), today.name)
    )
    assert.sameMembers([shown[0]!.photo, shown[1]!.photo], past)
    assert.equal(shown[2]!.photo, shown[0]!.photo)
  })

  test('leaves a new photo alone for two hours', ({ assert }) => {
    assert.isFalse(photoToShow(photos, at('10:30:00'), today.name)!.memory)
    assert.isTrue(photoToShow(photos, at('11:00:00'), today.name)!.memory)
  })

  test('never shows a memory before the latest photo was displayed', ({ assert }) => {
    for (const displayed of [null, past[0].name]) {
      const shown = photoToShow(photos, at('12:00:00'), displayed)
      assert.deepEqual(shown, { photo: today, memory: false })
    }
  })

  test('has no memory with a single photo', ({ assert }) => {
    assert.isFalse(photoToShow([today], at('12:00:00'), today.name)!.memory)
  })
})
