import { expect, test, type Page } from '@playwright/test'
import { execFileSync, spawn, type ChildProcess } from 'node:child_process'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { mkdirSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'

async function port() {
  const socket = createServer()
  socket.listen(0, '127.0.0.1')
  await once(socket, 'listening')
  const address = socket.address()
  socket.close()
  if (!address || typeof address === 'string') throw new Error('No loopback port')
  return address.port
}

const read = (p: Page) => p.locator('main').evaluate((el) => ({ ...el.dataset }))
const state = (p: Page, name: string, value: string | RegExp) =>
  expect(p.locator('main')).toHaveAttribute('data-' + name, value)
const connected = async (p: Page) => {
  await state(p, 'status', 'connected')
  await state(p, 'player', /^\d+$/)
}
function closeEnough(a: string | undefined, b: string | undefined) {
  const left = a!.split(',').map(Number),
    right = b!.split(',').map(Number)
  expect(left).toHaveLength(7)
  for (let i = 0; i < 7; i++) expect(Math.abs(left[i] - right[i])).toBeLessThan(0.015)
}
test('two riders, persistent scene swap, catch, late join and fresh bootstrap', async ({
  browser,
}, info) => {
  const addr = '127.0.0.1:' + (await port()),
    url = 'http://' + addr
  const binary = resolve('.tmp', 'test-' + process.pid + (process.platform === 'win32' ? '.exe' : ''))
  mkdirSync('.tmp', { recursive: true })
  execFileSync('go', ['build', '-o', binary, './cmd/server'], { env: { ...process.env, GOWORK: 'off' } })
  let server: ChildProcess | undefined
  const start = async () => {
    server = spawn(binary, [], {
      windowsHide: true,
      env: {
        ...process.env,
        GOLEM_ADDR: addr,
        GOLEM_HTTP_ADDR: addr,
        GOLEM_TICK_RATE: '20',
        GOLEM_SNAPSHOT_DIR: '',
        GOLEM_ADMIN_ADDR: '',
        GOLEM_PUBLIC_URL: '',
        GOLEM_WS_FALLBACK_URL: '',
      },
    })
    server.stderr?.on('data', (d) => {
      if (/panic|error|fatal/i.test(d)) console.error(d.toString())
    })
    await expect
      .poll(async () => {
        try {
          return (await fetch(url + '/api/realtime-config')).ok
        } catch {
          return false
        }
      })
      .toBe(true)
  }
  const stop = async () => {
    if (!server || server.exitCode !== null || server.signalCode !== null) return
    const exit = once(server, 'exit')
    server.kill()
    await exit
  }
  const errors: string[] = []
  const visitor = async (fallback = false) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } })
    if (fallback)
      await context.addInitScript(() => {
        Object.defineProperty(window, 'WebTransport', { value: undefined })
      })
    const page = await context.newPage()
    const plans: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('request', (req) => {
      if (req.url().endsWith('/api/realtime-config')) plans.push(req.url())
    })
    await page.goto(url)
    await connected(page)
    return { page, plans, context }
  }
  try {
    await start()
    const a = await visitor(),
      p = a.page
    await state(p, 'phase', 'Lower')
    await expect(p.getByText('Take lift up', { exact: false })).toBeVisible()
    const initial = await read(p)
    expect(initial.bot).toMatch(/^\d+$/)
    await expect(p.locator('canvas')).toHaveAttribute('aria-label', /MaintenanceBot #\d+/)
    await p.screenshot({ path: info.outputPath('lower.png') })
    const b = await visitor(true),
      q = b.page
    await state(p, 'players', '2')
    await state(q, 'players', '2')
    await expect(q.getByText('WebSocket')).toBeVisible()
    const peer = (await read(q)).player!
    expect(peer).not.toBe(initial.player)
    await state(q, 'bot', initial.bot!)
    await expect(q.locator('canvas')).toHaveAttribute('data-views', /^\d+(,\d+){4}$/)
    const views = await q.locator('canvas').getAttribute('data-views')
    await expect(p.locator('canvas')).toHaveAttribute('data-views', views!)
    const transport = await p.locator('.status span').innerText()
    console.log('Two clients on ' + transport + ' and ' + (await q.locator('.status span').innerText()))
    await q.keyboard.press('i')
    await expect(q.locator('aside')).toContainText('MAINTENANCE BOT · #' + initial.bot)
    await p.keyboard.down('e')
    await p.keyboard.down('e')
    await p.keyboard.up('e')
    await state(q, 'phase', 'Ascending')
    await q.getByRole('button', { name: /Deck plan/ }).click()
    await expect(q.locator('canvas')).toHaveCount(0)
    await expect(q.getByLabel('Deck plan, X and Z in metres')).toBeVisible()
    await expect(q.getByLabel('Maintenance bot', { exact: true })).toHaveCount(1)
    await state(q, 'player', peer)
    await state(q, 'phase', 'Ascending')
    await q.getByRole('button', { name: /3D view/ }).click()
    await expect(q.locator('canvas')).toHaveCount(1)
    await state(q, 'phase', 'Ascending')
    await state(p, 'phase', 'Upper')
    await state(q, 'phase', 'Upper')
    await state(p, 'trips', '1')
    await state(p, 'player', initial.player!)
    await p.keyboard.press('i')
    await expect(p.locator('aside')).toContainText('Accepted · Ascending')
    await p.keyboard.press('i')
    const [one, two] = await Promise.all([read(p), read(q)])
    expect(Number(one.height)).toBeCloseTo(2.5, 2)
    expect(Number(two.height)).toBeCloseTo(Number(one.height), 2)
    expect(Number(one.avatar!.split(',')[1])).toBeCloseTo(3.2, 1)
    expect(Number(two.avatar!.split(',')[1])).toBeCloseTo(3.2, 1)
    const first = one.avatar!.split(',').map(Number),
      second = two.avatar!.split(',').map(Number)
    expect(Math.hypot(first[0] - second[0], first[2] - second[2])).toBeGreaterThan(0.88)
    closeEnough(one.pose, two.pose)
    await p.screenshot({ path: info.outputPath('upper.png') })
    await p.keyboard.press('Space')
    await state(q, 'occupied', 'true')
    await state(p, 'arrivals', '1')
    for (let i = 0; i < 3; i++) {
      await q.getByRole('button', { name: /Deck plan/ }).click()
      await expect(q.locator('canvas')).toHaveCount(0)
      if (i === 0) {
        await expect(q.getByLabel('Maintenance route')).toHaveAttribute('points', /-?\d+(\.\d+)? /)
        await q.screenshot({ path: info.outputPath('plan.png') })
      }
      await q.getByRole('button', { name: /3D view/ }).click()
      await expect(q.locator('canvas')).toHaveCount(1)
      await expect(q.locator('canvas')).toHaveAttribute('data-views', views!)
      await expect(q.getByText('WebSocket')).toBeVisible()
      await state(q, 'player', peer)
      await state(q, 'bot', initial.bot!)
    }
    expect(b.plans).toHaveLength(1)
    expect(a.plans).toHaveLength(1)
    await state(q, 'arrivals', '1')
    const late = await visitor(true)
    await state(late.page, 'phase', 'Upper')
    await state(late.page, 'occupied', 'true')
    await state(late.page, 'arrivals', '0')
    await state(late.page, 'bot', initial.bot!)
    await expect
      .poll(async () => {
        const [a, b] = await Promise.all([read(p), read(late.page)])
        return (
          !!a.activity && a.activity === b.activity && !!a.destination && a.destination === b.destination
        )
      })
      .toBe(true)
    await state(p, 'players', '3')
    await expect
      .poll(async () => {
        const p1 = (await read(p)).pose!.split(',').map(Number),
          p2 = (await read(late.page)).pose!.split(',').map(Number)
        return p1.every((v, i) => Math.abs(v - p2[i]) < 0.015)
      })
      .toBe(true)
    await late.context.close()
    await state(q, 'players', '2')
    await expect(q.locator('canvas')).toHaveAttribute('data-views', views!)
    await p.keyboard.press('r')
    await state(q, 'occupied', 'false')
    await expect.poll(async () => Number((await read(q)).pose!.split(',')[0])).toBeCloseTo(0.54, 1)
    await p.keyboard.press('h')
    await expect(p.locator('nav')).toHaveCount(0)
    await p.keyboard.press('h')
    await p.keyboard.down('a')
    await expect.poll(async () => Number((await read(p)).avatar!.split(',')[0])).toBeLessThan(-1.04)
    await p.evaluate(() => window.dispatchEvent(new Event('blur')))
    await p.keyboard.up('a')
    await p.waitForTimeout(450)
    const stopped = Number((await read(p)).avatar!.split(',')[0])
    await p.waitForTimeout(450)
    expect(Number((await read(p)).avatar!.split(',')[0])).toBeCloseTo(stopped, 1)
    await b.context.close()
    await state(p, 'players', '1')
    await expect(p.locator('canvas')).toHaveAttribute('data-views', /^\d+(,\d+){3}$/)
    await stop()
    // A hard stop sends no QUIC close frame. Allow Chromium to detect the idle connection.
    await expect(p.locator('main')).toHaveAttribute('data-status', /reconnecting|disconnected|failed/, {
      timeout: 45000,
    })
    await start()
    const retry = p.getByRole('button', { name: 'Retry' })
    if (await retry.isVisible()) await retry.click()
    await connected(p)
    expect(a.plans.length).toBeGreaterThan(1)
    await state(p, 'players', '1')
    await state(p, 'phase', 'Lower')
    await state(p, 'arrivals', '0')
    expect(errors).toEqual([])
    await a.context.close()
  } finally {
    await stop()
    rmSync(binary, { force: true })
  }
})
