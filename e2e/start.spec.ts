import { expect, figure, heading, test } from './app'

test('the app opens on the dashboard, and all five sections show sample data', async ({ page }) => {
  await page.goto('/')
  await expect(heading(page, 'Dashboard')).toBeVisible()
  await expect(page.getByRole('heading', { name: '4 follow-ups need doing' })).toBeVisible()
  await expect(figure(page, 'Revenue won')).toHaveText('$931,000')
  await expect(figure(page, 'Open pipeline')).toHaveText('$698,600')
  await expect(figure(page, 'Deals won')).toHaveText('27')
  for (const name of ['Revenue won by month', 'Deals won by month'])
    await expect(page.getByRole('region', { name }).locator('svg').first()).toBeVisible()
  await expect(page.getByRole('region', { name: 'Sales funnel' }).getByRole('listitem')).toHaveCount(5)
  await expect(page.getByRole('region', { name: 'Recent activity' }).getByRole('listitem')).toHaveCount(5)

  for (const [section, count] of [['Organizations', '20 organizations'], ['Contacts', '40 contacts'], ['Deals', '55 deals']]) {
    await page.getByRole('navigation').getByRole('link', { name: section }).click()
    await expect(heading(page, section)).toBeVisible()
    await expect(page.getByText(count, { exact: true })).toBeVisible()
  }
  await page.getByRole('navigation').getByRole('link', { name: 'Pipeline' }).click()
  await expect(page.locator('.card')).toHaveCount(18 + 5 + 5)
})

test('a wrong address and a missing record say so', async ({ page, allowedErrors }) => {
  allowedErrors.push(/404/)
  await page.goto('/nowhere')
  await expect(heading(page, 'Page not found')).toBeVisible()
  await page.goto('/deals/9999')
  await expect(heading(page, 'Not found')).toBeVisible()
  await page.getByRole('link', { name: 'Go to the dashboard' }).click()
  await expect(heading(page, 'Dashboard')).toBeVisible()
})
