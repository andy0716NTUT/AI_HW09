import { defineConfig } from '@playwright/test';
import fs from 'node:fs';
const installedChrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const executablePath = process.env.CHROME_PATH || (process.platform === 'win32' && fs.existsSync(installedChrome) ? installedChrome : undefined);
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45000,
  expect: { timeout: 8000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['json', { outputFile: 'test-results/results.json' }]],
  use: { baseURL: process.env.TEST_BASE_URL || 'http://127.0.0.1:4173/AI_HW09/',
    viewport: { width: 1280, height: 800 }, headless: true, launchOptions: { executablePath }, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  webServer: process.env.TEST_BASE_URL ? undefined : { command: 'python scripts/serve.py --port 4173', url: 'http://127.0.0.1:4173/AI_HW09/', reuseExistingServer: !process.env.CI, timeout: 15000 }
});
