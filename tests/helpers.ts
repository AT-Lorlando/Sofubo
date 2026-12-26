import { readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import sharp from 'sharp'

/** A plain JPEG of the given size. */
export function jpeg(width: number, height: number) {
  return sharp({ create: { width, height, channels: 3, background: '#a73' } })
    .jpeg()
    .toBuffer()
}

/** Uploads currently sitting in the temp folder. */
export async function leftovers() {
  const names = await readdir(tmpdir())
  return names.filter((name) => name.startsWith('sofubo-upload-'))
}

/** A stand-in for Koya's push relay: records what it receives, answers `status` with `body`. */
export async function fakeRelay(status = 200, body: object = { ok: true, sent: 1, failed: 0 }) {
  const { createServer } = await import('node:http')
  const requests: { authorization?: string; body: any }[] = []
  const server = createServer((req, res) => {
    let data = ''
    req.on('data', (chunk) => (data += chunk))
    req.on('end', () => {
      requests.push({ authorization: req.headers.authorization, body: JSON.parse(data || 'null') })
      res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body))
    })
  })
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok))
  const { port } = server.address() as { port: number }
  return {
    url: `http://127.0.0.1:${port}/api/v1/push/sofubo`,
    requests,
    close: () => new Promise<void>((ok) => server.close(() => ok())),
  }
}
