import { ArrowRight, Mail, NotepadText, Phone, type LucideIcon } from 'lucide-react'
import type { Activity } from '../api/types'

export const ACTIVITY_ICONS: Record<Activity['type'], LucideIcon> = {
  call: Phone,
  email: Mail,
  note: NotepadText,
  stage_change: ArrowRight,
}

export const ACTIVITY_LABELS: Record<Activity['type'], string> = {
  call: 'Call',
  email: 'Email',
  note: 'Note',
  stage_change: 'Stage change',
}
