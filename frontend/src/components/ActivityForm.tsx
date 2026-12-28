import { useForm } from 'react-hook-form'
import { useSave } from '../api/hooks'
import type { Activity, LoggedType } from '../api/types'
import { nowInput } from '../lib/dates'
import { Field, FormDialog } from './FormDialog'
import { ACTIVITY_ICONS } from './icons'

const TYPES: { id: LoggedType; label: string }[] = [
  { id: 'call', label: 'Call' },
  { id: 'email', label: 'Email' },
  { id: 'note', label: 'Note' },
]

/** Log an activity on one contact or deal, or edit one. */
export function ActivityForm(props: {
  activity?: Activity
  about?: { contact_id: number } | { deal_id: number }
  onClose: () => void
}) {
  const { activity, about, onClose } = props
  const save = useSave<Activity>('activities')
  const { register, handleSubmit, formState, watch } = useForm({
    defaultValues: {
      type: (activity?.type ?? 'call') as LoggedType,
      description: activity?.description ?? '',
      happened_at: activity?.happened_at.slice(0, 16) ?? nowInput(),
      follow_up_on: activity?.follow_up_on ?? '',
      done: activity?.done ?? false,
    },
  })
  const { errors, dirtyFields } = formState
  const submit = handleSubmit(({ happened_at, follow_up_on, ...values }) =>
    save.mutate(
      {
        id: activity?.id,
        ...about,
        ...values,
        // Left alone, a new activity gets the exact time and an old one keeps its seconds.
        ...(dirtyFields.happened_at && { happened_at }),
        follow_up_on: follow_up_on || null,
      },
      { onSuccess: onClose },
    ),
  )
  return (
    <FormDialog
      title={activity ? 'Edit activity' : 'Log activity'}
      saveLabel={activity ? 'Save' : 'Log activity'}
      saving={save.isPending}
      error={save.error}
      onClose={onClose}
      onSubmit={submit}
    >
      <fieldset className="types wide">
        <legend>Type</legend>
        {TYPES.map(({ id, label }) => {
          const Icon = ACTIVITY_ICONS[id]
          return (
            <label key={id}>
              <input type="radio" value={id} {...register('type')} />
              <Icon size={16} aria-hidden />
              {label}
            </label>
          )
        })}
      </fieldset>
      <Field label="Description" wide error={errors.description?.message}>
        <textarea
          rows={3}
          {...register('description', {
            validate: (v) => !!v.trim() || 'Say what happened, or what needs doing',
          })}
        />
      </Field>
      <Field label="When it happened" error={errors.happened_at?.message}>
        <input
          type="datetime-local"
          {...register('happened_at', { required: 'Enter a date and time' })}
        />
      </Field>
      <Field label="Follow-up date" hint="Leave blank if there's nothing to do next">
        <input type="date" {...register('follow_up_on')} />
      </Field>
      {watch('follow_up_on') && (
        <label className="row wide">
          <input type="checkbox" className="check" {...register('done')} />
          The follow-up is done
        </label>
      )}
    </FormDialog>
  )
}
