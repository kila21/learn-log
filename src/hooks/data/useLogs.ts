import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { Chapter, LogEntry } from '../../types'
import { deleteLogEntry, fetchLogEntries, saveLogEntry } from '../../services/logs'
import { todayKey } from '../../lib/date'
import { uid } from '../../lib/id'
import { queryKeys } from './keys'
import { byDateDesc, removeById, upsertById, useOptimisticMutation } from './optimistic'

export function useLogEntries() {
  return useQuery({ queryKey: queryKeys.logs, queryFn: fetchLogEntries })
}

export function useSaveLogEntry() {
  return useOptimisticMutation<LogEntry[], LogEntry>({
    queryKey: queryKeys.logs,
    mutationFn: saveLogEntry,
    apply: (list, log) => byDateDesc(upsertById(list, log)),
    errorTitle: 'Could not save the study log',
  })
}

export function useDeleteLogEntry() {
  return useOptimisticMutation<LogEntry[], string>({
    queryKey: queryKeys.logs,
    mutationFn: deleteLogEntry,
    apply: removeById,
    errorTitle: 'Could not delete the study log',
  })
}

/** Adds a chapter to today's log, creating the log if there is none yet. */
export function useAddChapterToday() {
  const qc = useQueryClient()
  const save = useSaveLogEntry()
  const addChapter = (chapter: Omit<Chapter, 'id'>, minutes: number) => {
    const today = todayKey()
    const existing = (qc.getQueryData<LogEntry[]>(queryKeys.logs) ?? []).find((l) => l.date === today)
    const newChapter: Chapter = { id: uid(), ...chapter }
    save.mutate(
      existing
        ? { ...existing, chapters: [...existing.chapters, newChapter], minutes: existing.minutes + minutes }
        : { id: uid(), date: today, chapters: [newChapter], minutes, note: '' },
    )
  }
  return { addChapter, isPending: save.isPending }
}
