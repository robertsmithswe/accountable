/** The buttons at the top of a record's page. */
export const RecordActions = (props: {
  onEdit: () => void
  onDelete: () => void
  onLog?: () => void
}) => (
  <>
    <button className="btn quiet" onClick={props.onDelete}>
      Delete
    </button>
    <button className={props.onLog ? 'btn quiet' : 'btn'} onClick={props.onEdit}>
      Edit
    </button>
    {props.onLog && (
      <button className="btn" onClick={props.onLog}>
        Log activity
      </button>
    )}
  </>
)
