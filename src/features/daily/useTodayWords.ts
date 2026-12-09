import { useEffect, useMemo } from 'react'
import { ngslRank, pickDaily } from '../../lib/daily'
import { todayKey } from '../../lib/date'
import { useWords } from '../../hooks/data/useWords'
import { useSettingsQuery } from '../../hooks/data/useSettings'
import { useDailyPick, useKnownWords, useSaveDailyPick } from '../../hooks/data/useTodayData'

export type DailyState = 'todo' | 'known' | 'saved'

export interface TodayWord {
  word: string
  rank: number | undefined
  state: DailyState
}

export interface TodayWords {
  date: string
  items: TodayWord[]
  done: number
  total: number
  isLoading: boolean
  error: Error | null
  refetch: () => void
}

/**
 * Today's new words. The pick is saved in the database, so it stays the same all day
 * and on every device, even after you mark words as known or save them.
 */
/** The last pick sent to the server. The hook runs in several components; this stops duplicate saves. */
let lastSaved = ''

export function useTodayWords(): TodayWords {
  const today = todayKey()
  const wordsQ = useWords()
  const knownQ = useKnownWords()
  const settingsQ = useSettingsQuery()
  const pickQ = useDailyPick(today)
  const savePick = useSaveDailyPick(today)

  const queries = [wordsQ, knownQ, settingsQ, pickQ]
  const ready = wordsQ.isSuccess && knownQ.isSuccess && settingsQ.isSuccess && pickQ.isSuccess
  const count = settingsQ.data?.dailyCount ?? 0
  const stored = pickQ.data ?? null

  const saved = useMemo(() => new Set((wordsQ.data ?? []).map((w) => w.english.trim().toLowerCase())), [wordsQ.data])
  const known = useMemo(() => new Set(knownQ.data ?? []), [knownQ.data])

  const words = useMemo(() => {
    if (!ready) return []
    const current = stored ?? []
    if (current.length >= count) return current.slice(0, count)
    // First visit today, or the daily count was raised: add new words.
    return pickDaily(today, count, new Set([...known, ...saved]), current)
    // `saved`/`known` only matter when new words are picked, so they are read but not tracked here.
  }, [ready, stored, today, count])

  const { mutate, isPending } = savePick
  useEffect(() => {
    if (!ready || isPending || words.length === 0) return
    const key = `${today}|${words.join()}`
    if ((!stored || stored.join() !== words.join()) && lastSaved !== key) {
      lastSaved = key
      mutate(words, { onError: () => (lastSaved = '') })
    }
  }, [ready, isPending, stored, words, today, mutate])

  const items = words.map<TodayWord>((word) => ({
    word,
    rank: ngslRank(word),
    state: saved.has(word) ? 'saved' : known.has(word) ? 'known' : 'todo',
  }))

  return {
    date: today,
    items,
    done: items.filter((i) => i.state !== 'todo').length,
    total: items.length,
    isLoading: queries.some((q) => q.isPending && !q.isError),
    error: queries.find((q) => q.isError && q.data === undefined)?.error ?? null,
    refetch: () => queries.forEach((q) => q.isError && void q.refetch()),
  }
}
