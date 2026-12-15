import { defineConfig, devices } from '@playwright/test';

const desktop = { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } };
const android = { ...devices['Pixel 5'], viewport: { width: 393, height: 852 } };
const phone = (name, width, height) => ({ ...devices[name], viewport: { width, height } });

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  timeout: 90_000,
  use: {
    baseURL: 'http://127.0.0.1:8517',
    locale: 'de-DE',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop-1440', use: desktop },
    { name: 'android-393', use: android, testMatch: '**/layout.spec.js' },
    { name: 'iphone-320', use: phone('iPhone SE', 320, 568), testMatch: '**/layout.spec.js' },
    { name: 'iphone-375', use: phone('iPhone SE', 375, 667), testMatch: '**/layout.spec.js' },
    { name: 'iphone-390', use: phone('iPhone 13', 390, 844), testMatch: '**/layout.spec.js' },
    { name: 'iphone-430', use: phone('iPhone 15 Pro Max', 430, 932), testMatch: '**/layout.spec.js' },
  ],
  webServer: {
    command: 'python3 scripts/test_server.py',
    url: 'http://127.0.0.1:8517/one-minute/',
    reuseExistingServer: false,
  },
});
