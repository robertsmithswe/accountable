import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { moveDeal } from '../lib/board'
import { ApiError, request } from './client'
import type { Activity, Dashboard, Deal, DeletePreview, Kind, RecordOf, Stage } from './types'

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        // The backend is on this computer, so carry on when the internet is off.
        networkMode: 'always',
        retry: (failures, error) =>
          failures < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
      mutations: { networkMode: 'always' },
    },
  })

export const useRecords = <K extends Kind>(kind: K) =>
  useQuery({ queryKey: [kind], queryFn: () => request<RecordOf[K][]>('GET', kind) })

export const useRecord = <K extends Kind>(kind: K, id: number) =>
  useQuery({
    queryKey: [kind, id],
    queryFn: () => request<RecordOf[K]>('GET', `${kind}/${id}`),
  })

export const useTimeline = (kind: 'contacts' | 'deals', id: number) =>
  useQuery({
    queryKey: [kind, id, 'timeline'],
    queryFn: () => request<Activity[]>('GET', `${kind}/${id}/timeline`),
  })

export const useDashboard = () =>
  useQuery({ queryKey: ['dashboard'], queryFn: () => request<Dashboard>('GET', 'dashboard') })

/** The counts for a delete confirmation. Always fetched again, so they're never out of date. */
export const useDeletePreview = (kind: Kind, id: number) =>
  useQuery({
    queryKey: [kind, id, 'delete-preview'],
    queryFn: () => request<DeletePreview>('GET', `${kind}/${id}/delete-preview`),
    gcTime: 0,
  })

/** Add a record, or update it when it has an id. Every screen refreshes afterwards. */
export function useSave<T>(path: Kind | 'activities') {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id?: number } & Record<string, unknown>) =>
      id === undefined
        ? request<T>('POST', path, body)
        : request<T>('PATCH', `${path}/${id}`, body),
    onSuccess: () => client.invalidateQueries(),
  })
}

export function useDelete(path: Kind | 'activities') {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => request<void>('DELETE', `${path}/${id}`),
    onSuccess: (_, id) =>
      client.invalidateQueries({
        // The deleted record's own page may still be closing. Don't ask for it again.
        predicate: ({ queryKey }) => !(queryKey[0] === path && queryKey[1] === id),
      }),
  })
}

interface Move {
  deal: Deal
  stage: Stage
  beforeId: number | null
  previous: Deal[] | undefined
}

/** Move a card at once, then save. If saving fails, the card goes back. */
export function useMoveDeal(onError: (message: string) => void) {
  const client = useQueryClient()
  const mutation = useMutation({
    mutationKey: ['move-deal'],
    // One at a time and in order, because each place depends on the moves before it.
    scope: { id: 'move-deal' },
    mutationFn: ({ deal, stage, beforeId }: Move) =>
      request<Deal>('POST', `deals/${deal.id}/move`, { stage, before_id: beforeId }),
    onError: (error, { deal, previous }) => {
      client.setQueryData(['deals'], previous)
      onError(`${deal.name} couldn't be moved, so it's back where it was. ${error.message}`)
    },
    onSettled: () => {
      // While another move is waiting, refreshing would undo it on the screen.
      if (client.isMutating({ mutationKey: ['move-deal'] }) === 1) void client.invalidateQueries()
    },
  })
  return (deal: Deal, stage: Stage, beforeId: number | null) => {
    void client.cancelQueries({ queryKey: ['deals'] })
    const previous = client.getQueryData<Deal[]>(['deals'])
    client.setQueryData<Deal[]>(['deals'], (deals = []) => moveDeal(deals, deal.id, stage, beforeId))
    mutation.mutate({ deal, stage, beforeId, previous })
  }
}
