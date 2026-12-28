import { useForm } from 'react-hook-form'
import { useSave } from '../api/hooks'
import type { Organization } from '../api/types'
import { Field, FormDialog } from './FormDialog'

export function OrganizationForm(props: { organization?: Organization; onClose: () => void }) {
  const { organization, onClose } = props
  const save = useSave<Organization>('organizations')
  const { register, handleSubmit, formState } = useForm({
    defaultValues: {
      name: organization?.name ?? '',
      website: organization?.website ?? '',
      industry: organization?.industry ?? '',
      notes: organization?.notes ?? '',
    },
  })
  return (
    <FormDialog
      title={organization ? 'Edit organization' : 'Add organization'}
      saveLabel={organization ? 'Save' : 'Add organization'}
      saving={save.isPending}
      error={save.error}
      onClose={onClose}
      onSubmit={handleSubmit((values) =>
        save.mutate({ id: organization?.id, ...values }, { onSuccess: onClose }),
      )}
    >
      <Field label="Name" wide error={formState.errors.name?.message}>
        <input {...register('name', { validate: (v) => !!v.trim() || 'Enter a name' })} />
      </Field>
      <Field label="Industry">
        <input {...register('industry')} />
      </Field>
      <Field label="Website">
        <input {...register('website')} />
      </Field>
      <Field label="Notes" wide>
        <textarea rows={4} {...register('notes')} />
      </Field>
    </FormDialog>
  )
}
