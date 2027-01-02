import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  fullyParallel: false,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:5181',
    viewport: { width: 1280, height: 820 },
    headless: true,
    // Isolate local-only E2E runs from hitting production Cloudflare D1
    actionTimeout: 10_000,
  },
  webServer: {
    command: 'npx vite --host 127.0.0.1 --port 5181',
    url: 'http://127.0.0.1:5181',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
