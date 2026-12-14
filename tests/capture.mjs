import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'

// Capture only an actual moving frame from an already running fresh server.
const browser = await chromium.launch({
  args: process.platform === 'win32' ? ['--use-angle=d3d11'] : ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  await page.goto(process.env.FOUNDRY_URL || 'http://127.0.0.1:8112/')
  const game = page.locator('main[data-player][data-phase=Lower]')
  await game.waitFor({ timeout: 15000 })
  await page.evaluate(() => document.fonts.ready)
  await page.locator('canvas[data-views]').waitFor()
  // Capture the shared ride once the inspector has finished at the drums.
  await page.locator('main[data-activity=Waiting]').waitFor({ timeout: 15000 })
  await page.keyboard.press('e')
  const rising = page.locator('main[data-phase=Ascending][data-activity=Riding]')
  await rising.waitFor()
  await page.waitForFunction(() => Number(document.querySelector('main')?.dataset.height) > 1.24)
  const shot = await page.screenshot()
  if (!(await rising.count())) throw new Error('The screenshot missed the moving car')
  await mkdir('docs', { recursive: true })
  await writeFile('docs/showcase.png', shot)
} finally {
  await browser.close()
}
