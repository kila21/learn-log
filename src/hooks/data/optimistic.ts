import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { toast } from '../../components/Toast'
import { errorMessage } from '../../services/errors'

interface OptimisticOptions<TCache, TVars> {
  queryKey: QueryKey
  mutationFn: (vars: TVars) => Promise<void>
  /** Returns the cache as it will look after the change. */
  apply: (cache: TCache, vars: TVars) => TCache
  /** Toast title when the change fails (the change is then rolled back). */
  errorTitle: string
}

interface Snapshot<TCache> {
  previous: TCache | undefined
}

/**
 * A mutation that updates the cache at once (optimistic), rolls back and shows a toast on error,
 * and refetches from the server after the last pending change for this key.
 */
export function useOptimisticMutation<TCache, TVars>({ queryKey, mutationFn, apply, errorTitle }: OptimisticOptions<TCache, TVars>) {
  const qc = useQueryClient()
  return useMutation<void, Error, TVars, Snapshot<TCache>>({
    mutationKey: queryKey,
    mutationFn,
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey })
      const previous = qc.getQueryData<TCache>(queryKey)
      if (previous !== undefined) qc.setQueryData<TCache>(queryKey, apply(previous, vars))
      return { previous }
    },
    onError: (error, _vars, snapshot) => {
      if (snapshot?.previous !== undefined) qc.setQueryData(queryKey, snapshot.previous)
      toast.error(errorTitle, errorMessage(error))
    },
    onSettled: async () => {
      // Several quick changes (e.g. review answers): refetch only once, after the last one.
      if (qc.isMutating({ mutationKey: queryKey }) === 1) await qc.invalidateQueries({ queryKey })
    },
  })
}

/* ---------- Small list helpers for `apply` ---------- */

export function upsertById<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list]
}

export function removeById<T extends { id: string }>(list: T[], id: string): T[] {
  return list.filter((x) => x.id !== id)
}

export const byDateDesc = <T extends { date: string }>(list: T[]): T[] => [...list].sort((a, b) => b.date.localeCompare(a.date))
