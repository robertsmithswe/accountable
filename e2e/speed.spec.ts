import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { card, column, dollars, expect, figure, python, test } from './app'

// Recording a trace copies the page during the drop, which would be timed too.
test.use({ trace: 'off' })

test('every screen is ready within 2 seconds with the largest data', async ({ page }) => {
  execFileSync(python, [path.join(import.meta.dirname, 'fill_large.py')])
  // The first visit only warms up the development server.
  for (const address of ['/', '/pipeline']) {
    await page.goto(address)
    await page.waitForLoadState('networkidle')
  }
  const screens = [
    ['/', page.getByRole('region', { name: 'Sales funnel' })],
    ['/organizations', page.getByText('500 organizations', { exact: true })],
    ['/contacts', page.getByText('2,000 contacts', { exact: true })],
    ['/deals', page.getByText('1,000 deals', { exact: true })],
    ['/pipeline', page.locator('.board')],
  ] as const
  for (const [address, ready] of screens) {
    const start = Date.now()
    await page.goto(address)
    await expect(ready).toBeVisible()
    const taken = Date.now() - start
    console.log(`${address} was ready in ${taken} ms`)
    expect(taken, address).toBeLessThan(2000)
  }

  // Time from dropping a card to its new total, measured in the page.
  const total = column(page, 'Qualified').getByLabel('Total value')
  const before = await total.textContent()
  const moved = card(page, 'Deal 0')
  const from = (await moved.boundingBox())!
  const to = (await card(page, 'Deal 2').boundingBox())!
  await page.mouse.move(from.x + 40, from.y + 40)
  await page.mouse.down()
  await page.mouse.move(to.x + 40, to.y + 40, { steps: 10 })
  await page.evaluate(() => {
    const total = document.querySelector('[aria-label="Qualified"] [aria-label="Total value"]')!
    addEventListener('pointerup', () => {
      const start = performance.now()
      new MutationObserver((_, observer) => {
        document.body.dataset.dropTook = String(Math.round(performance.now() - start))
        observer.disconnect()
      }).observe(total, { characterData: true, childList: true, subtree: true })
    }, { capture: true, once: true })
  })
  await page.mouse.up()
  await expect(total).not.toHaveText(before!)
  const took = Number(await page.locator('body').getAttribute('data-drop-took'))
  console.log(`A dropped card's totals changed in ${took} ms`)
  // About 300 ms with React's development build, which npm run dev uses, and 80 ms with its
  // production build. The limit leaves room for a busy computer.
  expect(took).toBeLessThan(500)
  expect(dollars(await figure(page, 'Open pipeline').textContent())).toBeGreaterThan(0)
})
