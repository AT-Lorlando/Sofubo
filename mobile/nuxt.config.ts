// The Android app: Nuxt 4 SPA on the kaji-ui layer, packaged by Capacitor. Only `nuxt generate` is
// shipped: there is no web server, the app calls the backend directly.
export default defineNuxtConfig({
  extends: [
    // KAJI_UI_PATH: a local checkout of the layer (Koya builds with it); the tagged release
    // otherwise (private repo: GIGET_AUTH must hold a GitHub token).
    process.env.KAJI_UI_PATH || [
      'github:AT-Lorlando/kaji-ui#v0.2.1',
      { install: true, auth: process.env.GIGET_AUTH },
    ],
  ],

  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  ssr: false,

  app: {
    pageTransition: false,
    layoutTransition: false,
  },

  runtimeConfig: {
    kaji: { app: 'sofubo' },
    // Both are frozen in the bundle by `pnpm generate`, which refuses to run without them.
    public: {
      /** Backend address (NUXT_PUBLIC_API_BASE). `/api` in dev: the layer's proxy to NUXT_API_URL. */
      apiBase: '/api',
      /** Manifest of the app's updates in Koya (NUXT_PUBLIC_UPDATE_MANIFEST_URL). */
      updateManifestUrl: '',
    },
  },
})
