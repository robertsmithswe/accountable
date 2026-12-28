import { useForm } from 'react-hook-form'
import { useRecords, useSave } from '../api/hooks'
import type { Contact } from '../api/types'
import { STATUSES } from '../lib/stages'
import { Field, FormDialog } from './FormDialog'
import { Options, optionalId } from './Options'

export function ContactForm(props: {
  contact?: Contact
  organizationId?: number
  onClose: () => void
}) {
  const { contact, onClose } = props
  const organizations = useRecords('organizations')
  const save = useSave<Contact>('contacts')
  const { register, handleSubmit, formState } = useForm({
    defaultValues: {
      name: contact?.name ?? '',
      job_title: contact?.job_title ?? '',
      email: contact?.email ?? '',
      phone: contact?.phone ?? '',
      status: contact?.status ?? 'lead',
      organization_id: String(contact?.organization_id ?? props.organizationId ?? ''),
    },
  })
  return (
    <FormDialog
      title={contact ? 'Edit contact' : 'Add contact'}
      saveLabel={contact ? 'Save' : 'Add contact'}
      saving={save.isPending}
      error={save.error ?? organizations.error}
      onClose={onClose}
      onSubmit={handleSubmit((values) =>
        save.mutate(
          { id: contact?.id, ...values, organization_id: optionalId(values.organization_id) },
          { onSuccess: onClose },
        ),
      )}
    >
      <Field label="Name" error={formState.errors.name?.message}>
        <input {...register('name', { validate: (v) => !!v.trim() || 'Enter a name' })} />
      </Field>
      <Field label="Status">
        <select {...register('status')}>
          {STATUSES.map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Organization">
        <select {...register('organization_id')}>
          <option value="">None</option>
          <Options
            records={organizations.data}
            current={{ id: contact?.organization_id, name: contact?.organization_name }}
          />
        </select>
      </Field>
      <Field label="Job title">
        <input {...register('job_title')} />
      </Field>
      <Field label="Email">
        <input type="email" {...register('email')} />
      </Field>
      <Field label="Phone">
        <input type="tel" {...register('phone')} />
      </Field>
    </FormDialog>
  )
}
