import type { Page } from '@playwright/test'
import { day, expect, getDeal, heading, row, test } from './app'

const dialog = (page: Page) => page.getByRole('dialog')
const confirm = (page: Page) => page.getByRole('alertdialog')

/** Search for a record, refresh, edit its name, then cancel a delete and do it. */
async function editAndDelete(page: Page, noun: string, name: string, consequence: string | RegExp) {
  const search = page.getByRole('searchbox')
  await search.fill(name)
  await expect(page.getByText(`1 ${noun}`, { exact: true })).toBeVisible()
  await page.reload()
  await search.fill(name)
  await page.getByRole('button', { name: `Edit ${name}` }).click()
  await dialog(page).getByLabel('Name').fill(`${name} 2`)
  await dialog(page).getByRole('button', { name: 'Save' }).click()
  await expect(dialog(page)).toBeHidden()
  await page.reload()
  await search.fill(name)
  await expect(row(page, `${name} 2`)).toBeVisible()

  await page.getByRole('button', { name: `Delete ${name} 2` }).click()
  await expect(confirm(page).getByText(consequence)).toBeVisible()
  await confirm(page).getByRole('button', { name: 'Cancel' }).click()
  await expect(row(page, `${name} 2`)).toBeVisible()
  await page.getByRole('button', { name: `Delete ${name} 2` }).click()
  await confirm(page).getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText(`No ${noun}s found`)).toBeVisible()
  await page.reload()
  await search.fill(name)
  await expect(page.getByText(`No ${noun}s found`)).toBeVisible()
}

async function sortsBy(page: Page, header: string, column: number, first: string, last: string) {
  const button = page.getByRole('columnheader', { name: header }).getByRole('button')
  const cell = page.getByRole('row').nth(1).getByRole('cell').nth(column)
  await button.click()
  await expect(cell).toHaveText(first)
  await button.click()
  await expect(cell).toHaveText(last)
}

test('organizations can be added, found, sorted, edited and deleted', async ({ page }) => {
  await page.goto('/organizations')
  await sortsBy(page, 'Industry', 1, 'Accounting', 'Retail')
  await page.getByRole('button', { name: 'Add organization' }).click()
  await dialog(page).getByRole('button', { name: 'Add organization' }).click()
  await expect(dialog(page).getByText('Enter a name')).toBeVisible()
  await dialog(page).getByLabel('Name').fill('Zephyr Kites')
  await dialog(page).getByLabel('Industry').fill('Toys')
  await dialog(page).getByRole('button', { name: 'Add organization' }).click()
  await expect(dialog(page)).toBeHidden()
  await editAndDelete(page, 'organization', 'Zephyr Kites', 'Nothing else is linked to it.')
})

test('contacts can be added, found, sorted, edited and deleted', async ({ page }) => {
  await page.goto('/contacts')
  await sortsBy(page, 'Organization', 2, 'Atlas Couriers', 'Whitby Marine')
  await page.getByRole('button', { name: 'Add contact' }).click()
  await dialog(page).getByLabel('Name').fill('Ivy Quill')
  await dialog(page).getByLabel('Organization').selectOption('Osprey Outdoor')
  await dialog(page).getByRole('button', { name: 'Add contact' }).click()
  await expect(dialog(page)).toBeHidden()
  await page.getByRole('searchbox').fill('Ivy Quill')
  await expect(row(page, 'Ivy Quill')).toContainText('Osprey Outdoor')
  await expect(row(page, 'Ivy Quill')).toContainText('Lead')
  await editAndDelete(page, 'contact', 'Ivy Quill', 'Nothing else is linked to it.')
})

test('deals can be added, found, sorted, edited and deleted', async ({ page }) => {
  await page.goto('/deals')
  await sortsBy(page, 'Value', 3, '$9,600', '$86,000')
  await page.getByRole('button', { name: 'Add deal' }).click()
  await dialog(page).getByLabel('Name').fill('Tent order')
  await dialog(page).getByLabel('Organization').selectOption('Osprey Outdoor')
  await dialog(page).getByLabel('Value (US dollars)').fill('7,250')
  await dialog(page).getByLabel('Expected close date').fill(day(-1))
  await dialog(page).getByRole('button', { name: 'Add deal' }).click()
  await expect(dialog(page)).toBeHidden()
  await page.getByRole('searchbox').fill('Tent order')
  for (const text of ['Osprey Outdoor', 'New', '$7,250', '5%', '1 day late'])
    await expect(row(page, 'Tent order')).toContainText(text)
  await editAndDelete(page, 'deal', 'Tent order', 'Its organization and contact will be kept.')
})

test('a change is still there after the backend restarts', async ({ page, backend }) => {
  await page.goto('/organizations')
  await page.getByRole('button', { name: 'Edit Verity Legal' }).click()
  await dialog(page).getByLabel('Name').fill('Verity Law')
  await dialog(page).getByRole('button', { name: 'Save' }).click()
  await expect(dialog(page)).toBeHidden()
  await backend.stop()
  await backend.start()
  await page.reload()
  await expect(row(page, 'Verity Law')).toBeVisible()
  await expect(page.getByText('20 organizations', { exact: true })).toBeVisible()
})

test('contacts filter by status, and records link to each other', async ({ page }) => {
  await page.goto('/contacts')
  const statuses = page.getByRole('row').getByRole('cell').locator('.status')
  await expect(statuses).toHaveCount(25)
  for (const status of ['Lead', 'Qualified', 'Customer']) {
    await page.getByRole('button', { name: status, exact: true }).click()
    await expect(statuses.filter({ hasNotText: status })).toHaveCount(0)
    expect(await statuses.count()).toBeGreaterThan(0)
  }
  await page.getByRole('searchbox').fill('Dana')
  await page.getByRole('link', { name: 'Dana Whitlock' }).click()
  await expect(heading(page, 'Dana Whitlock')).toBeVisible()
  await page.getByRole('link', { name: 'Haldane Freight' }).click()
  await expect(heading(page, 'Haldane Freight')).toBeVisible()
  await page.getByRole('region', { name: 'Deals' }).getByRole('link', { name: 'Dispatch software' }).click()
  await expect(heading(page, 'Dispatch software')).toBeVisible()
  await page.getByRole('region', { name: 'Details' }).getByRole('link', { name: 'Dana Whitlock' }).click()
  await expect(heading(page, 'Dana Whitlock')).toBeVisible()
})

test('deleting linked records keeps or deletes what the confirmation says', async ({ page, request }) => {
  const deal = await getDeal(request, 'Dispatch software')
  await page.goto(`/organizations/${deal.organization_id}`)
  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(
    confirm(page).getByText('2 contacts and 4 deals will be kept, with no organization.'),
  ).toBeVisible()
  await confirm(page).getByRole('button', { name: 'Delete' }).click()
  await expect(heading(page, 'Organizations')).toBeVisible()
  await expect(page.getByText('19 organizations', { exact: true })).toBeVisible()

  await page.goto(`/deals/${deal.id}`)
  await expect(page.getByRole('region', { name: 'Details' })).toContainText('Not set')
  await expect(page.getByRole('link', { name: 'Dana Whitlock' })).toBeVisible()
  const entries = page.getByRole('region', { name: 'Timeline' }).getByRole('listitem')
  await expect(entries).toHaveCount(3)
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(
    confirm(page).getByText('2 activities and 1 stage change will be deleted, including 1 open follow-up.'),
  ).toBeVisible()
  await confirm(page).getByRole('button', { name: 'Delete' }).click()
  await expect(heading(page, 'Deals')).toBeVisible()
  await page.goto(`/contacts/${deal.contact_id}`)
  await expect(heading(page, 'Dana Whitlock')).toBeVisible()
  await expect(page.getByText('Dispatch software')).toHaveCount(0)
})
