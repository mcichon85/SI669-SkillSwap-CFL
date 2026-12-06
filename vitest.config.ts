import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  define: { __DEV__: true },
  resolve: {
    alias: [{ find: /^react-native$/, replacement: fileURLToPath(new URL('./src/test-native.tsx', import.meta.url)) }],
  },
  test: {
    environment: 'jsdom',
    restoreMocks: true,
  },
})
