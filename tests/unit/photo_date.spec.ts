import { test } from '@japa/runner'
import { formatMemoryDate, formatPhotoDate, parsePhotoName, photoName } from '#services/photo_date'

test.group('formatPhotoDate', () => {
  test('formats in French, Paris time (winter)', ({ assert }) => {
    assert.equal(
      formatPhotoDate(new Date('2026-11-27T13:32:00Z')),
      'vendredi 27 novembre · 14 h 32'
    )
  })

  test('formats in French, Paris time (summer, single-digit hour)', ({ assert }) => {
    assert.equal(formatPhotoDate(new Date('2026-07-01T07:05:00Z')), 'mercredi 1 juillet · 9 h 05')
  })
})

test.group('formatMemoryDate', () => {
  const now = new Date('2027-01-02T12:00:00Z')

  test('gives the day, without the time', ({ assert }) => {
    assert.equal(formatMemoryDate(new Date('2027-01-01T13:32:00Z'), now), 'vendredi 1 janvier')
  })

  test('adds the year when it is not the current one, in Paris time', ({ assert }) => {
    assert.equal(formatMemoryDate(new Date('2026-12-19T11:33:00Z'), now), 'samedi 19 décembre 2026')
    assert.equal(formatMemoryDate(new Date('2026-12-31T23:30:00Z'), now), 'vendredi 1 janvier')
  })
})

test.group('photoName / parsePhotoName', () => {
  test('names a photo after its UTC timestamp', ({ assert }) => {
    assert.equal(photoName(new Date('2026-11-27T13:32:05.123Z')), '2026-11-27T13-32-05Z.jpg')
  })

  test('parses a name back to its date', ({ assert }) => {
    assert.equal(
      parsePhotoName('2026-11-27T13-32-05Z.jpg')?.toISOString(),
      '2026-11-27T13:32:05.000Z'
    )
  })

  test('rejects anything else', ({ assert }) => {
    assert.isNull(parsePhotoName('../.env'))
    assert.isNull(parsePhotoName('2026-11-27T13-32-05Z.png'))
    assert.isNull(parsePhotoName('2026-11-27T13-32-05Z.jpg/../x'))
    assert.isNull(parsePhotoName('2026-13-45T99-99-99Z.jpg'))
  })
})
