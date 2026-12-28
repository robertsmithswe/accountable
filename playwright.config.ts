import os from 'node:os'
import path from 'node:path'
import { defineConfig } from '@playwright/test'

// Ports and a database of their own, so tests never touch the user's records.
process.env.ACCOUNTABLE_DB = path.join(os.tmpdir(), 'accountable-e2e', 'test.db')
process.env.ACCOUNTABLE_API_PORT = '8001'
process.env.ACCOUNTABLE_WEB_PORT = '5174'

export default defineConfig({
  testDir: './e2e',
  // One shared database, so one test at a time.
  workers: 1,
  fullyParallel: false,
  // A leftover test.only would skip the rest, so it fails the run.
  forbidOnly: true,
  reporter: 'list',
  timeout: 45_000,
  use: {
    baseURL: 'http://localhost:5174',
    channel: 'chrome',
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev -w frontend',
    url: 'http://localhost:5174',
    reuseExistingServer: false,
  },
})
