import { test } from '@japa/runner'
import { cleanCaption } from '#services/caption'

test.group('cleanCaption', () => {
  test('keeps one line, without useless spaces', ({ assert }) => {
    assert.equal(cleanCaption('  Au marché\r\n avec\tLéa \u0000'), 'Au marché avec Léa')
  })

  test('is null when there is nothing to show', ({ assert }) => {
    for (const input of ['', '  \n ', undefined, null, ['a'], 12]) {
      assert.isNull(cleanCaption(input))
    }
  })

  test('cuts at 100 characters, never inside an emoji', ({ assert }) => {
    const caption = cleanCaption('a'.repeat(99) + '🎄🎄')!
    assert.equal(caption, 'a'.repeat(99) + '🎄')
  })
})
