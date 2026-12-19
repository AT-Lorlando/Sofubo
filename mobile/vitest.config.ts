import { defineConfig } from 'vitest/config'

// Unit tests of the app's own logic (no Nuxt runtime): app/**/__tests__/*.spec.ts.
export default defineConfig({
  test: {
    include: ['app/**/__tests__/**/*.spec.ts'],
    environment: 'node',
  },
})
