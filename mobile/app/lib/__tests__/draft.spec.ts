import { describe, expect, it, vi } from 'vitest'
import { createDraft, type Photo } from '../draft'

const stored: Photo = {
  name: '2026-12-19T10-00-00Z.jpg',
  url: '/photos/2026-12-19T10-00-00Z.jpg',
  takenAt: '2026-12-19T10:00:00.000Z',
  caption: null,
}
const file = (name = 'a.jpg', bytes = 10) => new File([new Uint8Array(bytes)], name)

/** A backend that answers, or fails, the upload on demand. */
function backend() {
  let settle!: { ok: () => void; fail: (error: unknown) => void }
  const uploaded: string[] = []
  const captions: unknown[] = []
  const api = vi.fn((path: string, options?: { body?: unknown }) => {
    if (path !== '/api/photos') return Promise.resolve({ photo: null })
    const body = options!.body as FormData
    uploaded.push((body.get('photo') as File).name)
    captions.push(body.get('caption'))
    return new Promise((resolve, reject) => {
      settle = { ok: () => resolve({ photo: stored }), fail: reject }
    })
  })
  const draft = createDraft(api as never)
  return {
    draft,
    api,
    uploaded,
    captions,
    ok: () => settle.ok(),
    fail: (e: unknown) => settle.fail(e),
  }
}

describe('createDraft', () => {
  it('sends the photo, then forgets it', async () => {
    const { draft, uploaded, ok } = backend()
    draft.set(file('a.jpg'))
    const done = draft.send()
    expect(draft.sending.value).toBe(true)
    await vi.waitFor(() => expect(uploaded).toEqual(['a.jpg']))
    ok()
    expect(await done).toEqual(stored)
    expect(draft.draft.value).toBeNull()
    expect(draft.sending.value).toBe(false)
  })

  it('sends the caption, then forgets it', async () => {
    const { draft, captions, ok } = backend()
    draft.set(file())
    draft.caption.value = 'Au marché'
    const done = draft.send()
    await vi.waitFor(() => expect(captions).toEqual(['Au marché']))
    ok()
    await done
    expect(draft.caption.value).toBe('')
  })

  it('keeps the caption when the upload fails', async () => {
    const { draft, captions, fail } = backend()
    draft.set(file())
    draft.caption.value = 'Au marché'
    const done = draft.send()
    await vi.waitFor(() => expect(captions).toHaveLength(1))
    fail({ statusCode: 500 })
    await done
    expect(draft.caption.value).toBe('Au marché')
  })

  it('never gives the caption of a photo to another one', async () => {
    const { draft, captions, ok } = backend()
    draft.set(file('first.jpg'))
    draft.caption.value = 'First'
    const done = draft.send()
    draft.set(file('second.jpg'))
    expect(draft.caption.value).toBe('')
    draft.caption.value = 'Second'
    await vi.waitFor(() => expect(captions).toEqual(['First']))
    ok()
    await done
    expect(draft.caption.value).toBe('Second')
    draft.clear()
    expect(draft.caption.value).toBe('')
  })

  it('keeps the photo when the upload fails, ready to be sent again', async () => {
    const { draft, uploaded, fail } = backend()
    const photo = file()
    draft.set(photo)
    const done = draft.send()
    await vi.waitFor(() => expect(uploaded).toHaveLength(1))
    fail({ statusCode: 500 })
    expect(await done).toBeNull()
    expect(draft.draft.value).toBe(photo)
    expect(draft.problem.value).toBe('Photo not sent: the server answered 500.')
    expect(draft.blocked.value).toBe(false)
  })

  it('does not upload when the backend cannot be reached', async () => {
    const api = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')))
    const draft = createDraft(api as never)
    draft.set(file())
    await draft.send()
    expect(api).toHaveBeenCalledTimes(1)
    expect(api).toHaveBeenCalledWith('/api/photo', expect.anything())
    expect(draft.problem.value).toContain('Check the home Wi-Fi or the VPN')
  })

  it('sends once, however many times the button is pressed', async () => {
    const { draft, uploaded, ok } = backend()
    draft.set(file())
    const done = draft.send()
    expect(await draft.send()).toBeNull()
    await vi.waitFor(() => expect(uploaded).toHaveLength(1))
    ok()
    await done
    expect(uploaded).toHaveLength(1)
  })

  it('keeps a photo shared while another one is being sent', async () => {
    const { draft, uploaded, ok } = backend()
    draft.set(file('first.jpg'))
    const done = draft.send()
    await vi.waitFor(() => expect(uploaded).toHaveLength(1))
    const second = file('second.jpg')
    draft.set(second)
    ok()
    expect(await done).toEqual(stored)
    expect(draft.draft.value).toBe(second)
  })

  it('says that the first photo failed when another one took its place', async () => {
    const { draft, uploaded, fail } = backend()
    draft.set(file('first.jpg'))
    const done = draft.send()
    await vi.waitFor(() => expect(uploaded).toHaveLength(1))
    const second = file('second.jpg')
    draft.set(second)
    fail({ statusCode: 500 })
    expect(await done).toBeNull()
    expect(draft.draft.value).toBe(second)
    expect(draft.problem.value).toBe('The previous photo was not sent.')
    expect(draft.blocked.value).toBe(false)
  })

  it('never sends a photo at fault, and forgets the fault with the next one', async () => {
    const { draft, api } = backend()
    draft.set(file('empty.jpg', 0))
    expect(draft.blocked.value).toBe(true)
    expect(await draft.send()).toBeNull()
    draft.block('No preview')
    expect(draft.problem.value).toBe('No preview')
    expect(api).not.toHaveBeenCalled()
    draft.set(file())
    expect(draft.blocked.value).toBe(false)
    expect(draft.problem.value).toBeNull()
  })

  it('cannot be cancelled while it is being sent', async () => {
    const { draft, uploaded, ok } = backend()
    const photo = file()
    draft.set(photo)
    const done = draft.send()
    await vi.waitFor(() => expect(uploaded).toHaveLength(1))
    draft.clear()
    expect(draft.draft.value).toBe(photo)
    ok()
    await done
    draft.set(photo)
    draft.clear()
    expect(draft.draft.value).toBeNull()
  })
})

describe('updates of the interface, which reload the page when the app leaves the screen', () => {
  function held() {
    const calls: string[] = []
    const updates = {
      hold: vi.fn(async () => void calls.push('hold')),
      release: vi.fn(async () => void calls.push('release')),
    }
    const api = vi.fn((path: string) =>
      Promise.resolve({ photo: path === '/api/photos' ? stored : null })
    )
    return { calls, updates, draft: createDraft(api as never, updates) }
  }

  it('wait before the camera opens', async () => {
    const { calls, draft } = held()
    await draft.pick(() => void calls.push('open'))
    expect(calls).toEqual(['hold', 'open'])
  })

  it('resume when nothing was picked', async () => {
    const { calls, draft } = held()
    await draft.pick(() => {})
    draft.pickCancelled()
    expect(calls).toEqual(['hold', 'release'])
  })

  it('wait for a shared photo until it is sent', async () => {
    const { calls, draft } = held()
    draft.set(file())
    expect(calls).toEqual(['hold'])
    await draft.send()
    expect(calls).toEqual(['hold', 'release'])
  })

  it('resume when the photo is cancelled', () => {
    const { calls, draft } = held()
    draft.set(file())
    draft.clear()
    expect(calls).toEqual(['hold', 'release'])
  })

  it('keep waiting when a photo was shared while the camera was open', async () => {
    const { calls, draft } = held()
    await draft.pick(() => {})
    draft.set(file())
    draft.pickCancelled()
    expect(calls).not.toContain('release')
  })

  it('never prevent the camera from opening', async () => {
    const { updates, draft } = held()
    updates.hold.mockRejectedValue(new Error('Failed to delay update'))
    const open = vi.fn()
    await draft.pick(open)
    expect(open).toHaveBeenCalledOnce()
  })
})
