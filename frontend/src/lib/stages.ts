import type { Stage, Status } from '../api/types'

/** The same order and usual probabilities as backend/app/stages.py. */
export const STAGES: { id: Stage; label: string; color: string; probability: number }[] = [
  { id: 'new', label: 'New', color: '#06D6A0', probability: 5 },
  { id: 'qualified', label: 'Qualified', color: '#FFC145', probability: 20 },
  { id: 'proposal', label: 'Proposal', color: '#F78C6B', probability: 40 },
  { id: 'negotiation', label: 'Negotiation', color: '#118AB2', probability: 75 },
  { id: 'won', label: 'Won', color: '#073B4C', probability: 100 },
  { id: 'lost', label: 'Lost', color: '#8FA3AA', probability: 0 },
]

export const stageInfo = (id: Stage) => STAGES.find((s) => s.id === id)!
export const stageIndex = (id: Stage) => STAGES.findIndex((s) => s.id === id)
export const isOpen = (stage: Stage) => stage !== 'won' && stage !== 'lost'

export const STATUSES: { id: Status; label: string }[] = [
  { id: 'lead', label: 'Lead' },
  { id: 'qualified', label: 'Qualified' },
  { id: 'customer', label: 'Customer' },
]
