import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { AppData } from '../../types'
import { deleteAllData, exportData, importData } from '../../services/backup'
import { downloadJson } from '../../lib/storage'
import { todayKey } from '../../lib/date'
import { toast } from '../../components/Toast'
import { errorMessage } from '../../services/errors'

export function useImportData() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ data, replace }: { data: AppData; replace: boolean }) => importData(data, replace),
    onSuccess: () => qc.invalidateQueries(),
    onError: (error) => toast.error('Import failed — nothing was changed', errorMessage(error)),
  })
}

export function useExportData() {
  return useMutation({
    mutationFn: exportData,
    onSuccess: (data) => {
      downloadJson(data, `learn-log-${todayKey()}.json`)
      toast.success('Backup downloaded', `${data.words.length} words, ${data.logs.length} logs, ${data.challenges.length} challenges`)
    },
    onError: (error) => toast.error('Export failed', errorMessage(error)),
  })
}

export function useDeleteAllData() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: deleteAllData,
    onSuccess: async () => {
      await qc.invalidateQueries()
      toast.success('All data deleted')
    },
    onError: (error) => toast.error('Could not delete your data', errorMessage(error)),
  })
}
