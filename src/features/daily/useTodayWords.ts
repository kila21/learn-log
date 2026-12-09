import { useEffect, useMemo } from 'react'
import { useData } from '../../store/DataContext'
import { ngslRank, pickDaily } from '../../lib/daily'
import { todayKey } from '../../lib/date'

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
}

/**
 * Today's new words. The pick is saved in the data, so it stays the same all day,
 * even after you mark words as known or save them.
 */
export function useTodayWords(): TodayWords {
  const { data, setDaily } = useData()
  const today = todayKey()
  const count = data.settings.dailyCount

  const saved = useMemo(() => new Set(data.words.map((w) => w.english.trim().toLowerCase())), [data.words])
  const known = useMemo(() => new Set(data.knownWords), [data.knownWords])

  const words = useMemo(() => {
    const current = data.daily?.date === today ? data.daily.words : []
    if (current.length >= count) return current.slice(0, count)
    // First visit today, or the daily count was raised: add new words.
    const excluded = new Set([...known, ...saved])
    return pickDaily(today, count, excluded, current)
    // `saved`/`known` only matter when new words are picked, so they are read but not tracked here.
  }, [data.daily, today, count])

  useEffect(() => {
    const stored = data.daily
    if (!stored || stored.date !== today || stored.words.join() !== words.join()) {
      setDaily({ date: today, words })
    }
  }, [data.daily, today, words, setDaily])

  const items = words.map<TodayWord>((word) => ({
    word,
    rank: ngslRank(word),
    state: saved.has(word) ? 'saved' : known.has(word) ? 'known' : 'todo',
  }))

  return { date: today, items, done: items.filter((i) => i.state !== 'todo').length, total: items.length }
}
