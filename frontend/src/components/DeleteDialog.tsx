import { AlertDialog } from 'radix-ui'
import type { ReactNode } from 'react'
import { useDelete, useDeletePreview } from '../api/hooks'
import type { Activity, Kind } from '../api/types'
import { describeDelete } from '../lib/deletes'

interface Props {
  onClose: () => void
  onDeleted?: () => void
}

/** Asks before deleting a record, and says what happens to the records linked to it. */
export function DeleteDialog(props: Props & { kind: Kind; record: { id: number; name: string } }) {
  const { kind, record } = props
  const preview = useDeletePreview(kind, record.id)
  return (
    <Confirm {...props} path={kind} id={record.id} title={`Delete ${record.name}?`} ready={preview.isSuccess && !preview.isFetching}>
      {preview.data ? (
        describeDelete(kind, preview.data).map((line) => <p key={line}>{line}</p>)
      ) : (
        <p>{preview.error ? preview.error.message : "Checking what's linked to it."}</p>
      )}
    </Confirm>
  )
}

export function DeleteActivityDialog(props: Props & { activity: Activity }) {
  const { activity } = props
  const open = activity.follow_up_on && !activity.done
  return (
    <Confirm {...props} path="activities" id={activity.id} title={`Delete this ${activity.type}?`} ready>
      <p>"{activity.description}"</p>
      <p>
        1 activity will be deleted{open ? ', including 1 open follow-up' : ''}. Nothing else changes.
      </p>
    </Confirm>
  )
}

function Confirm(
  props: Props & {
    path: Kind | 'activities'
    id: number
    title: string
    ready: boolean
    children: ReactNode
  },
) {
  const remove = useDelete(props.path)
  const confirm = () =>
    remove.mutate(props.id, {
      onSuccess: () => {
        props.onClose()
        props.onDeleted?.()
      },
    })
  return (
    <AlertDialog.Root open onOpenChange={(open) => !open && props.onClose()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="overlay" />
        <AlertDialog.Content className="dialog narrow">
          <AlertDialog.Title>{props.title}</AlertDialog.Title>
          <AlertDialog.Description asChild>
            <div className="consequences">{props.children}</div>
          </AlertDialog.Description>
          {remove.error && (
            <p className="form-error" role="alert">
              {remove.error.message}
            </p>
          )}
          <div className="row end">
            <AlertDialog.Cancel className="btn quiet">Cancel</AlertDialog.Cancel>
            <button className="btn dark" disabled={!props.ready || remove.isPending} onClick={confirm}>
              Delete
            </button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
