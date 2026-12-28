import type { Deal } from './api/types'

export const makeDeal = (more: Partial<Deal> & { id: number }): Deal => ({
  name: `Deal ${more.id}`,
  organization_id: 1,
  organization_name: 'Acme',
  contact_id: null,
  contact_name: null,
  stage: 'new',
  furthest_stage: 'new',
  value: 100_00,
  probability: 5,
  expected_close: '2099-01-01',
  actual_close: null,
  position: 0,
  created_at: '2026-01-01T09:00:00',
  ...more,
})
