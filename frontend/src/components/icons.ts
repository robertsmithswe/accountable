import { createLucideIcon, type LucideIcon } from 'lucide-react'
import type { Activity } from '../api/types'

// The icons drawn for docs/mockups/mockup-1-today-first.html, as Lucide icons.
const icon = (name: string, ...paths: string[]) =>
  createLucideIcon(
    name,
    paths.map((d) => ['path', { d, key: d }]),
  )

export const DashboardIcon = icon('dashboard', 'M4 19V11M10 19V5M16 19v-6M21 19H3')
export const OrganizationsIcon = icon(
  'organizations',
  'M5 20V5h9v15M14 10h5v10M8 9h3M8 13h3M3 20h18',
)
export const ContactsIcon = icon(
  'contacts',
  'M8.5 8a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0',
  'M5 20c.6-4 3.4-6 7-6s6.4 2 7 6',
)
export const DealsIcon = icon('deals', 'M4 8h16v11H4zM9 8V5h6v3M4 13h16')
export const PipelineIcon = createLucideIcon('pipeline', [
  ['path', { d: 'M5 5v14M12 5v9M19 5v5', strokeWidth: 4, key: 'columns' }],
])

export const ACTIVITY_ICONS: Record<Activity['type'], LucideIcon> = {
  call: icon(
    'call',
    'M6 4h3l2 5-2 1.5c1 2 2.5 3.5 4.5 4.5L15 13l5 2v3c0 1-1 2-2 2C11 20 4 13 4 6c0-1 1-2 2-2z',
  ),
  email: icon('email', 'M4 6h16v12H4zM4 7l8 6 8-6'),
  note: icon('note', 'M6 4h12v16H6zM9 9h6M9 13h6'),
  stage_change: icon('stage-change', 'M4 12h15M13 6l6 6-6 6'),
}

export const ACTIVITY_LABELS: Record<Activity['type'], string> = {
  call: 'Call',
  email: 'Email',
  note: 'Note',
  stage_change: 'Stage change',
}
