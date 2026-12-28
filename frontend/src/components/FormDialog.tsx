import { X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useId, type FormEventHandler, type ReactElement, type ReactNode, cloneElement } from 'react'

export function FormDialog(props: {
  title: string
  saveLabel: string
  saving: boolean
  error: Error | null
  onSubmit: FormEventHandler
  onClose: () => void
  children: ReactNode
}) {
  return (
    <Dialog.Root open onOpenChange={(open) => !open && props.onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="dialog" aria-describedby={undefined}>
          <div className="row between">
            <Dialog.Title>{props.title}</Dialog.Title>
            <Dialog.Close className="icon" aria-label="Close">
              <X size={18} />
            </Dialog.Close>
          </div>
          <form onSubmit={props.onSubmit} noValidate>
            <div className="fields">{props.children}</div>
            {props.error && (
              <p className="form-error" role="alert">
                {props.error.message}
              </p>
            )}
            <div className="row end">
              <Dialog.Close className="btn quiet" type="button">
                Cancel
              </Dialog.Close>
              <button className="btn" type="submit" disabled={props.saving}>
                {props.saving ? 'Saving' : props.saveLabel}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

type ControlProps = { id?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }

/** A label, one control, and what's wrong with it. */
export function Field(props: {
  label: string
  error?: string
  hint?: string
  wide?: boolean
  children: ReactElement<ControlProps>
}) {
  const id = useId()
  const note = props.error ?? props.hint
  return (
    <div className={props.wide ? 'field wide' : 'field'}>
      <label htmlFor={id}>{props.label}</label>
      {cloneElement(props.children, {
        id,
        'aria-invalid': props.error ? true : undefined,
        'aria-describedby': note ? `${id}-note` : undefined,
      })}
      {note && (
        <span id={`${id}-note`} className={props.error ? 'field-error' : 'small soft'}>
          {note}
        </span>
      )}
    </div>
  )
}
