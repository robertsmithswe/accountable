import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// The end-to-end tests set these, so they never use the real app's ports.
const port = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173)
const apiPort = Number(process.env.ACCOUNTABLE_API_PORT ?? 8000)

export default defineConfig({
  plugins: [react()],
  // A cache of their own too, so the tests can run while the app is open.
  cacheDir: process.env.ACCOUNTABLE_WEB_PORT ? 'node_modules/.vite-e2e' : undefined,
  server: {
    port,
    strictPort: true,
    proxy: { '/api': `http://127.0.0.1:${apiPort}` },
  },
  test: {
    environment: 'jsdom',
    // A leftover test.only would skip the rest, so it fails the run.
    allowOnly: false,
    setupFiles: './src/test-setup.ts',
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
