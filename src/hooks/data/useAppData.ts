import { DEFAULT_SETTINGS, type Challenge, type LogEntry, type Settings, type Word } from '../../types'
import { useLogEntries } from './useLogs'
import { useChallenges } from './useChallenges'
import { useWords } from './useWords'
import { useSettingsQuery } from './useSettings'
import { useKnownWords } from './useTodayData'

export interface AppDataView {
  logs: LogEntry[]
  challenges: Challenge[]
  words: Word[]
  knownWords: string[]
  settings: Settings
  /** True until every query has loaded once. */
  isLoading: boolean
  /** The first error, if any query failed before it had data. */
  error: Error | null
  refetch: () => void
}

const EMPTY: never[] = []

/** Everything a page like the Dashboard needs, from the separate cached queries. */
export function useAppData(): AppDataView {
  const logs = useLogEntries()
  const challenges = useChallenges()
  const words = useWords()
  const settings = useSettingsQuery()
  const known = useKnownWords()
  const all = [logs, challenges, words, settings, known]
  return {
    logs: logs.data ?? EMPTY,
    challenges: challenges.data ?? EMPTY,
    words: words.data ?? EMPTY,
    knownWords: known.data ?? EMPTY,
    settings: settings.data ?? DEFAULT_SETTINGS,
    isLoading: all.some((q) => q.isPending && !q.isError),
    error: all.find((q) => q.isError && q.data === undefined)?.error ?? null,
    refetch: () => all.forEach((q) => q.isError && void q.refetch()),
  }
}
