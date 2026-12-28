// Starts the backend on a test database, and resets it to the sample data before each test.
import { execFileSync, spawn, type ChildProcess } from 'node:child_process'
import path from 'node:path'
import { test as base, expect, type APIRequestContext, type Locator, type Page } from '@playwright/test'

const root = path.resolve(import.meta.dirname, '..')
export const python = path.join(
  root,
  process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python',
)
const cwd = path.join(root, 'backend')
const API = `http://127.0.0.1:${process.env.ACCOUNTABLE_API_PORT}/api`

class Backend {
  private process?: ChildProcess

  async start() {
    this.process = spawn(
      python,
      ['-m', 'uvicorn', 'app.main:create_app', '--factory', '--log-level', 'warning',
        '--host', '127.0.0.1', '--port', process.env.ACCOUNTABLE_API_PORT!],
      { cwd, stdio: 'inherit' },
    )
    await expect
      .poll(() => fetch(`${API}/health`).then((r) => r.ok, () => false), { timeout: 20_000 })
      .toBe(true)
  }

  async stop() {
    const child = this.process
    if (!child || child.exitCode !== null) return
    const exited = new Promise((resolve) => child.once('exit', resolve))
    child.kill()
    await exited
    // The port is free once nothing answers.
    await expect.poll(() => fetch(`${API}/health`).then(() => true, () => false)).toBe(false)
  }
}

interface Fixtures {
  /** Console errors the test expects, such as from a save it makes fail. */
  allowedErrors: RegExp[]
  watched: void
}

export const test = base.extend<Fixtures, { backend: Backend }>({
  backend: [
    async ({}, use) => {
      const backend = new Backend()
      await backend.start()
      await use(backend)
      await backend.stop()
    },
    { scope: 'worker', auto: true },
  ],
  allowedErrors: async ({}, use) => use([]),
  watched: [
    async ({ page, allowedErrors }, use) => {
      // --test makes it refuse to run on the real database.
      execFileSync(python, ['-m', 'app.seed', '--test'], { cwd })
      const problems: string[] = []
      page.on('console', (message) => {
        if (message.type() !== 'error') return
        if (!allowedErrors.some((allowed) => allowed.test(message.text())))
          problems.push(message.text())
      })
      page.on('pageerror', (error) => problems.push(String(error)))
      page.on('request', (request) => {
        const { protocol, hostname } = new URL(request.url())
        if (protocol.startsWith('http') && !['localhost', '127.0.0.1'].includes(hostname))
          problems.push(`Request left the computer: ${request.url()}`)
      })
      await use()
      expect(problems, 'problems in the browser').toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

export interface Deal {
  id: number
  name: string
  stage: string
  position: number
  value: number
  probability: number
  organization_id: number
  contact_id: number
  contact_name: string
  actual_close: string | null
}

export const getDeals = async (request: APIRequestContext): Promise<Deal[]> =>
  (await request.get(`${API}/deals`)).json()

export async function getDeal(request: APIRequestContext, name: string): Promise<Deal> {
  const deal = (await getDeals(request)).find((d) => d.name === name)
  if (!deal) throw new Error(`No deal called ${name}`)
  return deal
}

/** A date some days from today, as YYYY-MM-DD. */
export function day(offset = 0): string {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const heading = (page: Page, name: string) =>
  page.getByRole('heading', { level: 1, name, exact: true })

/** The figure beside a label, such as "Open pipeline". */
export const figure = (page: Page, label: string) =>
  page.locator('dl > div').filter({ has: page.getByText(label, { exact: true }) }).locator('.num')

export const dollars = (text: string | null) => Number((text ?? '').replace(/[$,]/g, ''))

export const row = (page: Page, name: string) =>
  page.getByRole('row').filter({ has: page.getByRole('link', { name, exact: true }) })

export const column = (page: Page, stage: string) =>
  page.getByRole('region', { name: stage, exact: true })
export const card = (page: Page, name: string) =>
  page.locator('.card-slot').filter({ has: page.getByText(name, { exact: true }) })
export const cardNames = (page: Page, stage: string) => column(page, stage).locator('.card b')

/** Drag with real mouse movements to just inside the top or bottom half of a target. */
export async function drag(page: Page, from: Locator, to: Locator, half: 'top' | 'bottom' = 'top') {
  await from.scrollIntoViewIfNeeded()
  const start = (await from.boundingBox())!
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2)
  await page.mouse.down()
  await page.mouse.move(start.x + start.width / 2 + 10, start.y + start.height / 2 + 5)
  const end = (await to.boundingBox())!
  const y = end.y + end.height * (half === 'top' ? 0.3 : 0.8)
  await page.mouse.move(end.x + end.width / 2, y, { steps: 15 })
  await page.mouse.move(end.x + end.width / 2, y + 1)
  await page.waitForTimeout(100)
  await page.mouse.up()
}
