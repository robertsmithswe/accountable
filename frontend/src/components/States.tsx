import type { UseQueryResult } from '@tanstack/react-query'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ApiError } from '../api/client'

export const Loading = () => (
  <div className="loading" role="status" aria-label="Loading">
    <i />
    <i />
    <i />
  </div>
)

export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="empty">
    <h2>{title}</h2>
    {children && <p className="soft">{children}</p>}
  </div>
)

export function ErrorState({ error, retry }: { error: Error; retry: () => void }) {
  if (error instanceof ApiError && error.status === 404) {
    return (
      <div className="panel empty">
        <h1>Not found</h1>
        <p className="soft">{error.message}</p>
        <Link className="btn" to="/">
          Go to the dashboard
        </Link>
      </div>
    )
  }
  return (
    <div className="panel empty" role="alert">
      <h2>This couldn't be loaded</h2>
      <p className="soft">{error.message}</p>
      <button className="btn" onClick={retry}>
        Try again
      </button>
    </div>
  )
}

/** Shows the loading or error state until there's data. */
export function Loaded<T>(props: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  const { data, error, refetch } = props.query
  // Keep showing what we have if only a refresh failed.
  if (data !== undefined) return props.children(data)
  if (error) return <ErrorState error={error} retry={() => void refetch()} />
  return <Loading />
}

/** A message about something that went wrong, which stays until it's closed. */
export function Notice({ message, onClose }: { message: string | null; onClose: () => void }) {
  if (!message) return null
  return (
    <div className="notice" role="alert">
      <span>{message}</span>
      <button className="icon" aria-label="Close message" onClick={onClose}>
        <X size={18} />
      </button>
    </div>
  )
}
