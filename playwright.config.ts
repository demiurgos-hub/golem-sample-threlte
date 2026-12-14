import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  timeout: 140000,
  expect: { timeout: 12000 },
  reporter: 'list',
  use: {
    browserName: 'chromium',
    launchOptions: {
      args: process.platform === 'win32' ? ['--use-angle=d3d11'] : ['--enable-unsafe-swiftshader'],
    },
  },
})
