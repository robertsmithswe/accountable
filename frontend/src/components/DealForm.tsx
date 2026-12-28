import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useRecords, useSave } from '../api/hooks'
import type { Deal, Stage } from '../api/types'
import { today } from '../lib/dates'
import { moneyInput, parseMoney } from '../lib/money'
import { isOpen, stageInfo, STAGES } from '../lib/stages'
import { Field, FormDialog } from './FormDialog'
import { optionalId } from './Options'

export interface DealDefaults {
  stage?: Stage
  organization_id?: number | null
  contact_id?: number | null
}

export function DealForm(props: { deal?: Deal; defaults?: DealDefaults; onClose: () => void }) {
  const { deal, defaults, onClose } = props
  const organizations = useRecords('organizations')
  const contacts = useRecords('contacts')
  if (organizations.data && contacts.data) {
    return (
      <LoadedForm
        deal={deal}
        defaults={defaults}
        onClose={onClose}
        organizations={organizations.data}
        contacts={contacts.data}
      />
    )
  }
  return (
    <FormDialog
      title={deal ? 'Edit deal' : 'Add deal'}
      saveLabel="Save"
      saving
      error={organizations.error ?? contacts.error}
      onClose={onClose}
      onSubmit={(event) => event.preventDefault()}
    >
      <p className="soft">Loading</p>
    </FormDialog>
  )
}

function LoadedForm(props: {
  deal?: Deal
  defaults?: DealDefaults
  onClose: () => void
  organizations: { id: number; name: string }[]
  contacts: { id: number; name: string; organization_id: number | null }[]
}) {
  const { deal, onClose, organizations, contacts } = props
  const start = deal ?? props.defaults
  const startStage = start?.stage ?? 'new'
  const startProbability = deal?.probability ?? stageInfo(startStage).probability
  const save = useSave<Deal>('deals')
  // Until the user types a probability, it follows the stage.
  const [typed, setTyped] = useState(false)
  const { register, handleSubmit, formState, watch, setValue, getValues } = useForm({
    defaultValues: {
      name: deal?.name ?? '',
      organization_id: String(start?.organization_id ?? ''),
      contact_id: String(start?.contact_id ?? ''),
      stage: startStage,
      value: deal ? moneyInput(deal.value) : '',
      probability: String(startProbability),
      expected_close: deal?.expected_close ?? '',
      actual_close: deal?.actual_close ?? today(),
    },
  })
  const { errors } = formState
  const organizationId = optionalId(watch('organization_id'))
  // A new deal always has an expected date. After that, the form shows the one that counts.
  const showsActual = deal !== undefined && !isOpen(watch('stage'))
  const theirs = contacts.filter((c) => organizationId && c.organization_id === organizationId)
  const others = contacts.filter((c) => !theirs.includes(c))

  const submit = handleSubmit((values) => {
    const body = {
      id: deal?.id,
      name: values.name,
      organization_id: optionalId(values.organization_id),
      contact_id: optionalId(values.contact_id),
      stage: values.stage,
      value: parseMoney(values.value),
      ...(typed && { probability: Number(values.probability) }),
      ...(showsActual
        ? { actual_close: values.actual_close }
        : { expected_close: values.expected_close }),
    }
    save.mutate(body, { onSuccess: onClose })
  })

  return (
    <FormDialog
      title={deal ? 'Edit deal' : 'Add deal'}
      saveLabel={deal ? 'Save' : 'Add deal'}
      saving={save.isPending}
      error={save.error}
      onClose={onClose}
      onSubmit={submit}
    >
      <Field label="Name" wide error={errors.name?.message}>
        <input {...register('name', { validate: (v) => !!v.trim() || 'Enter a name' })} />
      </Field>
      <Field
        label="Organization"
        error={errors.organization_id?.message}
        hint={organizations.length ? undefined : 'Add an organization first, on its own page.'}
      >
        <select
          {...register('organization_id', {
            // A deal whose organization was deleted can still be edited without one.
            required: deal && !deal.organization_id ? false : 'Choose an organization',
            onChange: () => {
              // Don't leave behind a contact from the organization chosen before.
              const contact = contacts.find((c) => c.id === optionalId(getValues('contact_id')))
              const chosen = optionalId(getValues('organization_id'))
              if (contact?.organization_id && contact.organization_id !== chosen)
                setValue('contact_id', '')
            },
          })}
        >
          <option value="">{deal && !deal.organization_id ? 'None' : 'Choose one'}</option>
          <RecordOptions records={organizations} />
        </select>
      </Field>
      <Field label="Main contact">
        <select {...register('contact_id')}>
          <option value="">None</option>
          {theirs.length > 0 && (
            <optgroup label="At this organization">
              <RecordOptions records={theirs} />
            </optgroup>
          )}
          <optgroup label={theirs.length ? 'Everyone else' : 'All contacts'}>
            <RecordOptions records={others} />
          </optgroup>
        </select>
      </Field>
      <Field label="Value (US dollars)" error={errors.value?.message}>
        <input
          inputMode="decimal"
          {...register('value', {
            validate: (v) => parseMoney(v) !== null || 'Enter an amount, such as 12500',
          })}
        />
      </Field>
      {showsActual ? (
        <Field label="Actual close date" error={errors.actual_close?.message}>
          <input
            type="date"
            max={today()}
            {...register('actual_close', {
              shouldUnregister: true,
              validate: (v) =>
                !v ? 'Enter a date' : v <= today() || "The date can't be in the future",
            })}
          />
        </Field>
      ) : (
        <Field label="Expected close date" error={errors.expected_close?.message}>
          <input
            type="date"
            {...register('expected_close', { shouldUnregister: true, required: 'Enter a date' })}
          />
        </Field>
      )}
      <Field label="Stage">
        <select
          {...register('stage', {
            onChange: (event) => {
              if (typed) return
              const stage: Stage = event.target.value
              const usual = stage === deal?.stage ? startProbability : stageInfo(stage).probability
              setValue('probability', String(usual), { shouldValidate: formState.isSubmitted })
            },
          })}
        >
          {STAGES.map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Probability (%)" error={errors.probability?.message}>
        <input
          inputMode="numeric"
          {...register('probability', {
            onChange: () => setTyped(true),
            validate: (v) =>
              (/^\d+$/.test(v.trim()) && Number(v) <= 100) || 'Enter a whole number from 0 to 100',
          })}
        />
      </Field>
    </FormDialog>
  )
}

const RecordOptions = ({ records }: { records: { id: number; name: string }[] }) =>
  records.map(({ id, name }) => (
    <option key={id} value={id}>
      {name}
    </option>
  ))
