import { useQuery } from '@tanstack/react-query'
import { addKnownWord, clearKnownWords, fetchDailyPick, fetchKnownWords, removeKnownWord, saveDailyPick } from '../../services/todayWords'
import { queryKeys } from './keys'
import { useOptimisticMutation } from './optimistic'

/* ---------- Known words ---------- */

export function useKnownWords() {
  return useQuery({ queryKey: queryKeys.knownWords, queryFn: fetchKnownWords })
}

export function useMarkKnown() {
  return useOptimisticMutation<string[], string>({
    queryKey: queryKeys.knownWords,
    mutationFn: addKnownWord,
    apply: (list, word) => (list.includes(word.toLowerCase()) ? list : [...list, word.toLowerCase()]),
    errorTitle: 'Could not save “I know it”',
  })
}

export function useUnmarkKnown() {
  return useOptimisticMutation<string[], string>({
    queryKey: queryKeys.knownWords,
    mutationFn: removeKnownWord,
    apply: (list, word) => list.filter((w) => w !== word.toLowerCase()),
    errorTitle: 'Could not undo',
  })
}

export function useClearKnown() {
  return useOptimisticMutation<string[], void>({
    queryKey: queryKeys.knownWords,
    mutationFn: clearKnownWords,
    apply: () => [],
    errorTitle: 'Could not reset known words',
  })
}

/* ---------- Daily pick ---------- */

export function useDailyPick(date: string) {
  return useQuery({ queryKey: queryKeys.dailyPick(date), queryFn: () => fetchDailyPick(date) })
}

export function useSaveDailyPick(date: string) {
  return useOptimisticMutation<string[] | null, string[]>({
    queryKey: queryKeys.dailyPick(date),
    mutationFn: (words) => saveDailyPick(date, words),
    apply: (_old, words) => words,
    errorTitle: 'Could not save today’s words',
  })
}
