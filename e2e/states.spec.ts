import { column, expect, figure, getDeals, test } from './app'

const isApi = (url: URL) => url.pathname.startsWith('/api/')
const SCREENS = ['/', '/organizations', '/contacts', '/deals', '/pipeline']

test('every screen helps when there are no records', async ({ page, request }) => {
  for (const deal of await getDeals(request)) await request.delete(`/api/deals/${deal.id}`)
  for (const kind of ['contacts', 'organizations'])
    for (const { id } of await (await request.get(`/api/${kind}`)).json())
      await request.delete(`/api/${kind}/${id}`)

  await page.goto('/')
  await expect(page.getByText("You're all caught up")).toBeVisible()
  await expect(figure(page, 'Revenue won')).toHaveText('$0')
  await expect(page.getByText('No closed deals yet')).toBeVisible()
  await page.screenshot({ path: 'test-results/empty-dashboard.png', fullPage: true })
  for (const kind of ['organization', 'contact', 'deal']) {
    await page.goto(`/${kind}s`)
    await expect(page.getByText(`Add your first ${kind} with the button above.`)).toBeVisible()
  }
  await page.goto('/pipeline')
  await expect(column(page, 'Lost').getByRole('button', { name: 'Add deal' })).toBeVisible()
  await page.getByRole('button', { name: 'Add deal' }).first().click()
  await expect(page.getByText('Add an organization first, on its own page.')).toBeVisible()
})

test('every screen shows when it is loading and when it fails, and can try again', async ({ page, allowedErrors }) => {
  allowedErrors.push(/500/)
  for (const address of SCREENS) {
    let fail = true
    await page.route(isApi, async (route) => {
      if (!fail) return route.continue()
      await new Promise((resolve) => setTimeout(resolve, 300))
      await route.fulfill({ status: 500, body: '' })
    })
    await page.goto(address)
    await expect(page.getByRole('status', { name: 'Loading' })).toBeVisible()
    await expect(page.getByRole('alert')).toContainText("Accountable isn't responding")
    fail = false
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByRole('alert')).toBeHidden()
    await expect(page.locator('.dashboard, table, .board').first()).toBeVisible()
    await page.unroute(isApi)
  }
})
