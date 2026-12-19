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
