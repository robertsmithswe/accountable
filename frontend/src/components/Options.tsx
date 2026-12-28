/** The options of a list of records. Until they load, only the current one is there. */
export function Options(props: {
  records: { id: number; name: string }[] | undefined
  current: { id?: number | null; name?: string | null }
}) {
  const { records, current } = props
  const options = records ?? (current.id ? [{ id: current.id, name: current.name ?? '' }] : [])
  return options.map(({ id, name }) => (
    <option key={id} value={id}>
      {name}
    </option>
  ))
}

export const optionalId = (value: string) => (value ? Number(value) : null)
