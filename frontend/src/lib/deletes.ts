import type { DeletePreview, Kind } from '../api/types'
import { plural } from './money'

const list = (parts: string[]) => parts.join(' and ')
const some = (count: number, word: string) => (count ? [plural(count, word)] : [])

/** What a delete will do to linked records, in plain sentences. */
export function describeDelete(kind: Kind, counts: DeletePreview): string[] {
  const lines: string[] = []
  const unlinked = [...some(counts.contacts, 'contact'), ...some(counts.deals, 'deal')]
  if (unlinked.length) {
    const link = kind === 'organizations' ? 'organization' : 'main contact'
    lines.push(`${list(unlinked)} will be kept, with no ${link}.`)
  }
  const deleted = [
    ...some(counts.activities, 'activity').map((s) => s.replace('activitys', 'activities')),
    ...some(counts.stage_changes, 'stage change'),
  ]
  if (deleted.length) {
    const open = counts.open_follow_ups
    const including = open ? `, including ${plural(open, 'open follow-up')}` : ''
    lines.push(`${list(deleted)} will be deleted${including}.`)
  }
  if (kind === 'deals') lines.push('Its organization and contact will be kept.')
  return lines.length ? lines : ['Nothing else is linked to it.']
}
