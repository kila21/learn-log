import { useQuery, useQueryClient } from '@tanstack/react-query'
import { DEFAULT_SETTINGS, type Settings } from '../../types'
import { fetchSettings, saveSettings } from '../../services/settings'
import { queryKeys } from './keys'
import { useOptimisticMutation } from './optimistic'

export function useSettingsQuery() {
  return useQuery({ queryKey: queryKeys.settings, queryFn: fetchSettings })
}

/** Current settings; the defaults until they are loaded. */
export function useSettings(): Settings {
  return useSettingsQuery().data ?? DEFAULT_SETTINGS
}

export function useUpdateSettings() {
  const qc = useQueryClient()
  const mutation = useOptimisticMutation<Settings, Settings>({
    queryKey: queryKeys.settings,
    mutationFn: saveSettings,
    apply: (_old, next) => next,
    errorTitle: 'Could not save the setting',
  })
  const update = (patch: Partial<Settings>) => {
    const current = qc.getQueryData<Settings>(queryKeys.settings) ?? DEFAULT_SETTINGS
    mutation.mutate({ ...current, ...patch })
  }
  return { update, isPending: mutation.isPending }
}
