import { apiUrl } from '~/lib/api'

/**
 * `$fetch` bound to the API base: `/api` on the web (same-origin proxy), the full backend URL in
 * the native build. Paths are the backend's own (`/health`), without the prefix.
 */
export function useApi() {
  const { apiBase } = useRuntimeConfig().public
  return <T>(path: string, options?: Parameters<typeof $fetch>[1]) =>
    $fetch<T>(apiUrl(String(apiBase), path), options)
}
