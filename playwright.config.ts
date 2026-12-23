import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  // The tests share one fake endpoint, so they take turns.
  workers: 1,
  forbidOnly: Boolean(process.env['CI']),
  reporter: 'list',
  use: { baseURL: 'http://localhost:4200', trace: 'retain-on-failure', locale: 'en-US' },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: [
    {
      command: 'npm run backend',
      url: 'http://127.0.0.1:4010',
      reuseExistingServer: true,
      timeout: 120_000,
    },
    { command: 'npm start', url: 'http://localhost:4200', reuseExistingServer: true },
  ],
});
