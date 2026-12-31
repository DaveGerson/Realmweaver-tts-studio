import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:5317';

export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: 'npm exec -- vite --host 127.0.0.1 --port 5317 --strictPort --bypass-lock',
    url: baseURL,
  },
});
