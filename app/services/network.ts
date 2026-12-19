import { isIP } from 'node:net'

/** Host name of a `Host` header or of an origin's host, without port nor IPv6 brackets. */
function hostname(host: string): string {
  return host.replace(/:\d+$/, '').replace(/^\[(.*)\]$/, '$1')
}

/**
 * The app has no login: being on the LAN or the VPN is enough. A name that is
 * neither an IP address nor one of ours means a web page resolved its own
 * domain to this server (DNS rebinding).
 */
export function isAllowedHost(host: string | undefined): boolean {
  if (!host) return false
  const name = hostname(host)
  return isIP(name) !== 0 || name === 'localhost' || name.endsWith('.home.arpa')
}

/**
 * Browsers send `Origin` with every cross-site request: only our own pages and
 * the Android app (its web view runs on https://localhost) may send a photo.
 */
export function isAllowedOrigin(origin: string | undefined, host: string | undefined): boolean {
  if (origin === undefined) return true
  if (!URL.canParse(origin)) return false
  const url = new URL(origin)
  return url.hostname === 'localhost' || url.host === host
}
