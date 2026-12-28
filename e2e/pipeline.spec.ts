import { card, cardNames, column, day, dollars, drag, expect, figure, getDeal, getDeals, heading, row, test } from './app'

test.beforeEach(async ({ page }) => {
  await page.goto('/pipeline')
  await expect(card(page, 'Loyalty app')).toBeVisible()
})

test('dragging a card to another column changes its stage, probability and the totals', async ({ page }) => {
  const total = (stage: string) => column(page, stage).getByLabel('Total value')
  await expect(total('New')).toHaveText('$96,100')
  // Hold the save, to show that the totals don't wait for it.
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/move', async (route) => {
    await held
    await route.continue()
  })
  const before = dollars(await figure(page, 'Expected revenue').textContent())
  await drag(page, card(page, 'Fleet tracking pilot'), card(page, 'Point of sale'))
  await expect(total('New')).toHaveText('$64,100')
  await expect(total('Proposal')).toHaveText('$232,000')
  await expect(figure(page, 'Open pipeline')).toHaveText('$698,600')
  // $32,000 goes from 5% to 40%.
  expect(dollars(await figure(page, 'Expected revenue').textContent())).toBe(before + 11_200)
  const order = ['Dispatch software', 'Clinic records upgrade', 'Fleet tracking pilot', 'Point of sale', 'Client portal']
  await expect(cardNames(page, 'Proposal')).toHaveText(order)

  const saved = page.waitForResponse('**/move')
  release()
  await saved
  await page.reload()
  await expect(cardNames(page, 'Proposal')).toHaveText(order)
  await page.getByRole('navigation').getByRole('link', { name: 'Deals' }).click()
  await expect(row(page, 'Fleet tracking pilot')).toContainText('Proposal')
  await expect(row(page, 'Fleet tracking pilot')).toContainText('40%')
})

test('a card dragged within its column stays where it was dropped', async ({ page, backend }) => {
  const names = cardNames(page, 'New')
  await expect(names).toHaveText(['Fleet tracking pilot', 'Annual support plan', 'Warehouse sensors', 'Website refresh', 'Staff scheduling'])
  await drag(page, card(page, 'Fleet tracking pilot'), card(page, 'Warehouse sensors'), 'bottom')
  await expect(names).toHaveText(['Annual support plan', 'Warehouse sensors', 'Fleet tracking pilot', 'Website refresh', 'Staff scheduling'])
  await drag(page, card(page, 'Staff scheduling'), card(page, 'Annual support plan'))
  const order = ['Staff scheduling', 'Annual support plan', 'Warehouse sensors', 'Fleet tracking pilot', 'Website refresh']
  await expect(names).toHaveText(order)
  await page.waitForLoadState('networkidle')
  await page.reload()
  await expect(names).toHaveText(order)
  await backend.stop()
  await backend.start()
  await page.reload()
  await expect(names).toHaveText(order)
})

test('cards move by keyboard, within a column and to another', async ({ page }) => {
  const press = async (...keys: string[]) => {
    for (const key of keys) {
      await page.keyboard.press(key)
      await page.waitForTimeout(300)
    }
  }
  await card(page, 'Fleet tracking pilot').focus()
  await press('Space', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'Space')
  const order = ['Annual support plan', 'Fleet tracking pilot', 'Warehouse sensors', 'Website refresh', 'Staff scheduling']
  await expect(cardNames(page, 'New')).toHaveText(order)

  await card(page, 'Website refresh').focus()
  await press('Space', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'Escape')
  await expect(cardNames(page, 'New')).toHaveText(order)

  await card(page, 'Website refresh').focus()
  await press('Space', 'ArrowRight', 'Space')
  await expect(column(page, 'Qualified').getByText('Website refresh', { exact: true })).toBeVisible()
  await page.waitForLoadState('networkidle')
  await page.reload()
  await expect(column(page, 'Qualified').getByText('Website refresh', { exact: true })).toBeVisible()

  await card(page, 'Website refresh').focus()
  await press('Enter')
  await expect(heading(page, 'Website refresh')).toBeVisible()
})

test('cards can go into an empty column, and below the last card showing', async ({ page, request }) => {
  // Empty the Negotiation column, then refill it from an empty start.
  for (const deal of (await getDeals(request)).filter((d) => d.stage === 'negotiation'))
    await request.post(`/api/deals/${deal.id}/move`, { data: { stage: 'new', before_id: null } })
  await page.reload()
  await expect(cardNames(page, 'Negotiation')).toHaveCount(0)
  await drag(page, card(page, 'Point of sale'), column(page, 'Negotiation'), 'bottom')
  await expect(cardNames(page, 'Negotiation')).toHaveText(['Point of sale'])

  // Won shows 5 of its 27 cards. One dropped below the fifth goes sixth, and stays in view.
  const names = cardNames(page, 'Won')
  await expect(names).toHaveCount(5)
  const showMore = column(page, 'Won').getByRole('button', { name: /Show \d+ more/ })
  await drag(page, card(page, 'Client portal'), showMore)
  await expect(names).toHaveCount(6)
  await expect(names.nth(5)).toHaveText('Client portal')
  await expect.poll(async () => (await getDeal(request, 'Client portal')).position).toBe(5)
  expect((await getDeal(request, 'Client portal')).stage).toBe('won')
  await expect(column(page, 'Won').getByLabel('Number of deals')).toHaveText('28')
  await showMore.click()
  await expect(names).toHaveCount(26)
  await showMore.click()
  await expect(names).toHaveCount(28)
})

test('a deal added in a column starts at that stage, and late deals are marked', async ({ page }) => {
  await expect(card(page, 'Annual support plan').getByText('10 days late')).toBeVisible()
  await expect(page.locator('.board .late')).toHaveCount(3)
  await expect(figure(page, 'Late deals')).toHaveText('3')
  await column(page, 'Proposal').getByRole('button', { name: 'Add deal' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByLabel('Stage')).toHaveValue('proposal')
  await expect(dialog.getByLabel('Probability (%)')).toHaveValue('40')
  await dialog.getByLabel('Name').fill('Van signage')
  await dialog.getByLabel('Organization').selectOption('Atlas Couriers')
  await dialog.getByLabel('Value (US dollars)').fill('5000')
  await dialog.getByLabel('Expected close date').fill(day(-2))
  await dialog.getByRole('button', { name: 'Add deal' }).click()
  await expect(cardNames(page, 'Proposal').first()).toHaveText('Van signage')
  await expect(card(page, 'Van signage').getByText('2 days late')).toBeVisible()
})

test('if a move cannot be saved, the card goes back and a message says so', async ({ page, allowedErrors }) => {
  allowedErrors.push(/500/)
  await page.route('**/move', (route) => route.fulfill({ status: 500, body: '' }))
  const before = await cardNames(page, 'New').allTextContents()
  await drag(page, card(page, 'Warehouse sensors'), card(page, 'Point of sale'))
  await expect(page.getByRole('alert')).toContainText("Warehouse sensors couldn't be moved")
  await expect(cardNames(page, 'New')).toHaveText(before)
  await expect(column(page, 'New').getByLabel('Total value')).toHaveText('$96,100')
  await page.getByRole('button', { name: 'Close message' }).click()
  await expect(page.getByRole('alert')).toBeHidden()
})
