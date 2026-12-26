import type { CapacitorConfig } from '@capacitor/cli'

// Read when the Android project is synced, at build time: the repo holds no address.
const apiBase = (process.env.NUXT_PUBLIC_API_BASE ?? '').trim().replace(/\/+$/, '')

const config: CapacitorConfig = {
  // Final: an app installed under another id is another app.
  appId: 'fr.astronix.sofubo',
  appName: 'Sofubo',
  webDir: '.output/public',
  server: {
    // The backend and the updates are plain http (LAN or VPN). On the default https://localhost the
    // web view would block the photos as mixed content, even with `allowMixedContent`.
    androidScheme: 'http',
  },
  android: {
    // Android 15 draws apps under the system bars: keep the page between them.
    adjustMarginsForEdgeToEdge: 'auto',
  },
  plugins: {
    // Daily reminder through Koya's relay (kaji-mobile).
    KajiMobile: {
      app: 'sofubo',
      relayUrl: (process.env.PUSH_RELAY_URL ?? '').trim().replace(/\/+$/, ''),
      apiBase: `${apiBase}/api`,
      accentHue: 120,
    },
    // Updates of the interface, driven by @kaji/app-update: manual mode, nothing goes to capgo.app.
    CapacitorUpdater: {
      autoUpdate: false,
      // Koya serves the updates in plain http, on the LAN or the VPN: the default refuses them.
      httpsOnly: false,
      updateUrl: '',
      statsUrl: '',
      channelUrl: '',
      appReadyTimeout: 10000,
      // Keeps the trace of an interface that failed to start, so it is never tried again.
      autoDeleteFailed: false,
      autoDeletePrevious: true,
      // A new APK ships its own interface: start from that one.
      resetWhenUpdate: true,
      shakeMenu: false,
    },
  },
}

export default config
