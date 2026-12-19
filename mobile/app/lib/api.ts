/** True for an absolute http(s) URL (the native build's API base). */
export function isAbsoluteHttpUrl(value: string): boolean {
  return /^https?:\/\/[^/]/i.test(value.trim())
}

/** Joins the API base (`/api` or `https://api.example.home.arpa`) and a path, one slash between. */
export function apiUrl(base: string, path: string): string {
  return `${base.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
}
