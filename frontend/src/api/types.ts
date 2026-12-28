export type Stage = 'new' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost'
export type Status = 'lead' | 'qualified' | 'customer'
export type LoggedType = 'note' | 'call' | 'email'
export type Kind = 'organizations' | 'contacts' | 'deals'

/** Money is whole cents. Dates are YYYY-MM-DD, and times are local with no time zone. */
export interface Organization {
  id: number
  name: string
  website: string | null
  industry: string | null
  notes: string | null
  created_at: string
  contact_count: number
  deal_count: number
  open_value: number
}

export interface Contact {
  id: number
  name: string
  email: string | null
  phone: string | null
  job_title: string | null
  status: Status
  organization_id: number | null
  organization_name: string | null
  created_at: string
}

export interface Deal {
  id: number
  name: string
  organization_id: number | null
  organization_name: string | null
  contact_id: number | null
  contact_name: string | null
  stage: Stage
  furthest_stage: Stage
  value: number
  probability: number
  expected_close: string
  actual_close: string | null
  position: number
  created_at: string
}

export interface Activity {
  id: number
  type: LoggedType | 'stage_change'
  description: string
  happened_at: string
  follow_up_on: string | null
  done: boolean
  contact_id: number | null
  deal_id: number | null
  deal_name: string | null
  contact_name: string | null
}

export interface DeletePreview {
  contacts: number
  deals: number
  activities: number
  stage_changes: number
  open_follow_ups: number
}

export interface Dashboard {
  today: string
  follow_ups: { overdue: Activity[]; today: Activity[]; upcoming: Activity[] }
  revenue_won: number
  deals_won: number
  win_rate: number | null
  open_pipeline: number
  open_deals: number
  expected_revenue: number
  months: { month: string; revenue: number; deals: number }[]
  funnel: { stage: Stage; value: number; deals: number }[]
  recent: Activity[]
}

export interface RecordOf {
  organizations: Organization
  contacts: Contact
  deals: Deal
}
