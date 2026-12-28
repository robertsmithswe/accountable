import { card, column, day, dollars, drag, expect, figure, getDeal, heading, test } from './app'

test('a call with a follow-up shows everywhere until it is done', async ({ page, request }) => {
  const deal = await getDeal(request, 'Point of sale')
  await page.goto(`/deals/${deal.id}`)
  await page.getByRole('button', { name: 'Log activity' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Log activity' }).click()
  await expect(dialog.getByText('Say what happened')).toBeVisible()
  await dialog.getByText('Call', { exact: true }).click()
  await dialog.getByLabel('Description').fill('Wants a card reader quote')
  await dialog.getByLabel('Follow-up date').fill(day())
  await dialog.getByRole('button', { name: 'Log activity' }).click()
  await expect(dialog).toBeHidden()

  const timeline = page.getByRole('region', { name: 'Timeline' })
  await expect(timeline.getByRole('listitem').first()).toContainText('Wants a card reader quote')
  await page.getByRole('region', { name: 'Details' }).getByRole('link', { name: deal.contact_name }).click()
  await expect(heading(page, deal.contact_name)).toBeVisible()
  const entry = timeline.getByRole('listitem').first()
  await expect(entry).toContainText('Wants a card reader quote')
  await expect(entry.getByRole('link', { name: 'Point of sale' })).toBeVisible()

  await page.getByRole('navigation').getByRole('link', { name: 'Dashboard' }).click()
  await expect(page.getByRole('heading', { name: '5 follow-ups need doing' })).toBeVisible()
  await page.getByRole('checkbox', { name: /Wants a card reader quote/ }).click()
  await expect(page.getByRole('heading', { name: '4 follow-ups need doing' })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: /Wants a card reader quote/ })).toHaveCount(0)

  // It stays in the timeline, where it can be edited and deleted.
  await page.goto(`/deals/${deal.id}`)
  await expect(timeline.getByRole('listitem').first()).toContainText('Followed up')
  await timeline.getByRole('button', { name: 'Edit call' }).first().click()
  await dialog.getByLabel('Description').fill('Card reader quote sent')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(timeline.getByRole('listitem').first()).toContainText('Card reader quote sent')
  await timeline.getByRole('button', { name: 'Delete call' }).first().click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('Card reader quote sent')).toHaveCount(0)
})

test('more upcoming follow-ups can be shown', async ({ page }) => {
  await page.goto('/')
  const tasks = page.getByRole('region', { name: 'Follow-ups' }).getByRole('listitem')
  await expect(tasks).toHaveCount(7)
  await page.getByRole('button', { name: 'Show 2 more' }).click()
  await expect(tasks).toHaveCount(9)
})

test('winning a deal changes the dashboard, its close date and its contact', async ({ page, request }) => {
  await page.goto('/')
  const revenue = figure(page, 'Revenue won')
  const before = dollars(await revenue.textContent())
  await page.getByRole('navigation').getByRole('link', { name: 'Pipeline' }).click()
  const deal = await getDeal(request, 'Guest Wi-Fi')
  await request.patch(`/api/contacts/${deal.contact_id}`, { data: { status: 'lead' } })
  await drag(page, card(page, 'Guest Wi-Fi'), column(page, 'Won').locator('.card').first())
  await expect(column(page, 'Won').getByText('Guest Wi-Fi')).toBeVisible()

  await page.getByRole('navigation').getByRole('link', { name: 'Dashboard' }).click()
  await expect(revenue).toHaveText(`$${(before + 34_500).toLocaleString('en-US')}`)
  await expect(figure(page, 'Deals won')).toHaveText('28')
  await expect(page.getByRole('region', { name: 'Recent activity' }).getByRole('listitem').first())
    .toContainText('Moved from Qualified to Won')
  expect((await getDeal(request, 'Guest Wi-Fi')).actual_close).toBe(day())
  await page.goto(`/contacts/${deal.contact_id}`)
  await expect(page.getByRole('region', { name: 'Details' })).toContainText('Customer')
})

test('the dashboard, the board and the tables agree', async ({ page }) => {
  await page.goto('/')
  const labels = ['Open pipeline', 'Expected revenue']
  const read = () => Promise.all(labels.map((label) => figure(page, label).textContent()))
  await expect(figure(page, 'Open pipeline')).toBeVisible()
  const dashboard = await read()
  await page.getByRole('navigation').getByRole('link', { name: 'Pipeline' }).click()
  await expect(figure(page, 'Late deals')).toBeVisible()
  expect(await read()).toEqual(dashboard)

  let columns = 0
  for (const stage of ['New', 'Qualified', 'Proposal', 'Negotiation'])
    columns += dollars(await column(page, stage).getByLabel('Total value').textContent())
  expect(columns).toBe(dollars(dashboard[0]))

  await page.getByRole('navigation').getByRole('link', { name: 'Organizations' }).click()
  const cells = page.locator('tbody td:nth-child(6)')
  await expect(cells).toHaveCount(20)
  const values = await cells.allTextContents()
  expect(values.reduce((sum, value) => sum + dollars(value), 0)).toBe(columns)
})
