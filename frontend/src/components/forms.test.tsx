import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactElement } from 'react'
import { createQueryClient } from '../api/hooks'
import type { Deal } from '../api/types'
import { today } from '../lib/dates'
import { makeDeal } from '../test-data'
import { DealForm } from './DealForm'
import { DeleteDialog } from './DeleteDialog'

const ANSWERS: Record<string, unknown> = {
  'GET /api/organizations': [{ id: 1, name: 'Acme' }],
  'GET /api/contacts': [{ id: 7, name: 'Ada Park', organization_id: 1 }],
  'GET /api/contacts/7/delete-preview': {
    contacts: 0, deals: 2, activities: 3, stage_changes: 0, open_follow_ups: 1,
  },
}
let sent: { call: string; body: unknown }[]
const onClose = vi.fn()

beforeEach(() => {
  sent = []
  onClose.mockClear()
  vi.stubGlobal('fetch', async (path: string, init: RequestInit) => {
    const call = `${init.method} ${path}`
    if (call in ANSWERS) return Response.json(ANSWERS[call])
    sent.push({ call, body: init.body && JSON.parse(String(init.body)) })
    return init.method === 'DELETE' ? new Response(null, { status: 204 }) : Response.json({})
  })
})

const show = (element: ReactElement) => {
  render(<QueryClientProvider client={createQueryClient()}>{element}</QueryClientProvider>)
  return userEvent.setup()
}

describe('DealForm', () => {
  const open = async (deal?: Deal) => {
    const user = show(<DealForm deal={deal} onClose={onClose} />)
    await screen.findByLabelText('Name')
    return user
  }
  const probability = () => screen.getByLabelText<HTMLInputElement>('Probability (%)').value

  it("shows what's missing and saves nothing", async () => {
    const user = await open()
    await user.click(screen.getByRole('button', { name: 'Add deal' }))
    for (const message of ['Enter a name', 'Choose an organization', 'Enter a date'])
      expect(await screen.findByText(message)).toBeVisible()
    expect(screen.getByText('Enter an amount, such as 12500')).toBeVisible()
    expect(sent).toEqual([])
  })

  it("follows the stage's probability and saves it as the usual one", async () => {
    const user = await open()
    expect(probability()).toBe('5')
    await user.selectOptions(screen.getByLabelText('Stage'), 'Negotiation')
    expect(probability()).toBe('75')
    await user.type(screen.getByLabelText('Name'), 'Big sale')
    await user.selectOptions(screen.getByLabelText('Organization'), 'Acme')
    await user.type(screen.getByLabelText('Value (US dollars)'), '1,250.50')
    await user.type(screen.getByLabelText('Expected close date'), '2099-05-01')
    await user.click(screen.getByRole('button', { name: 'Add deal' }))
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(sent).toEqual([
      {
        call: 'POST /api/deals',
        body: {
          name: 'Big sale', organization_id: 1, contact_id: null, stage: 'negotiation',
          value: 125050, expected_close: '2099-05-01',
        },
      },
    ])
  })

  it('keeps a typed probability when the stage changes', async () => {
    const user = await open(makeDeal({ id: 3, probability: 12 }))
    expect(probability()).toBe('12')
    await user.clear(screen.getByLabelText('Probability (%)'))
    await user.type(screen.getByLabelText('Probability (%)'), '66')
    await user.selectOptions(screen.getByLabelText('Stage'), 'Won')
    expect(probability()).toBe('66')
    // A closed deal shows its actual close date, starting from today.
    expect(screen.queryByLabelText('Expected close date')).toBeNull()
    expect(screen.getByLabelText('Actual close date')).toHaveValue(today())
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(sent[0]).toMatchObject({
      call: 'PATCH /api/deals/3',
      body: { stage: 'won', probability: 66, actual_close: today() },
    })
  })

  it("brings back a deal's own probability when its stage is put back", async () => {
    const user = await open(makeDeal({ id: 3, probability: 12 }))
    await user.selectOptions(screen.getByLabelText('Stage'), 'Proposal')
    expect(probability()).toBe('40')
    await user.selectOptions(screen.getByLabelText('Stage'), 'New')
    expect(probability()).toBe('12')
  })
})

describe('DeleteDialog', () => {
  const contact = { id: 7, name: 'Ada Park' }

  it('shows its counts, and does nothing on cancel', async () => {
    const user = show(<DeleteDialog kind="contacts" record={contact} onClose={onClose} />)
    expect(await screen.findByText('2 deals will be kept, with no main contact.')).toBeVisible()
    expect(
      screen.getByText('3 activities will be deleted, including 1 open follow-up.'),
    ).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onClose).toHaveBeenCalled()
    expect(sent).toEqual([])
  })

  it('deletes once confirmed', async () => {
    const onDeleted = vi.fn()
    const user = show(
      <DeleteDialog kind="contacts" record={contact} onClose={onClose} onDeleted={onDeleted} />,
    )
    await screen.findByText('2 deals will be kept, with no main contact.')
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(onDeleted).toHaveBeenCalled())
    expect(sent).toEqual([{ call: 'DELETE /api/contacts/7', body: undefined }])
  })
})
