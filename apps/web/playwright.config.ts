import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const baseURL = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173';
const authFile = path.join(path.dirname(fileURLToPath(import.meta.url)), 'e2e/.auth/user.json');
const isLocalBase = /^(https?:\/\/)?(127\.0\.0\.1|localhost)(:|\/|$)/i.test(baseURL);
const startWebServer = process.env.E2E_SKIP_WEBSERVER !== '1' && isLocalBase;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'e2e-report' }]],
  outputDir: 'test-results',
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    ...devices['Desktop Chrome'],
  },
  projects: isLocalBase
    ? [
        { name: 'setup', testMatch: /auth\.setup\.ts/ },
        {
          name: 'chromium',
          dependencies: ['setup'],
          testIgnore: [/auth\.setup\.ts/, /smoke\/auth\.spec\.ts/, /prod\//],
          use: { ...devices['Desktop Chrome'], storageState: authFile },
        },
        {
          name: 'chromium-auth',
          dependencies: ['setup'],
          testMatch: /smoke\/auth\.spec\.ts/,
          use: { ...devices['Desktop Chrome'], storageState: { cookies: [], origins: [] } },
        },
      ]
    : [
        {
          name: 'production',
          testMatch: /prod\//,
          use: { ...devices['Desktop Chrome'], storageState: { cookies: [], origins: [] } },
        },
      ],
  ...(startWebServer
    ? {
        webServer: [
          {
            command: 'pnpm --filter api dev',
            cwd: '../..',
            url: 'http://127.0.0.1:8787',
            reuseExistingServer: !process.env.CI,
            timeout: 180_000,
          },
          {
            command: 'pnpm --filter web dev',
            cwd: '../..',
            url: baseURL,
            reuseExistingServer: !process.env.CI,
            timeout: 180_000,
          },
        ],
      }
    : {}),
});
