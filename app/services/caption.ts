export const CAPTION_MAX = 100

/** The caption as shown on the tablet: one line, at most 100 characters; null when empty. */
export function cleanCaption(input: unknown): string | null {
  if (typeof input !== 'string') return null
  const line = input.replace(/[\s\p{Cc}]+/gu, ' ').trim()
  return [...line].slice(0, CAPTION_MAX).join('').trimEnd() || null
}
