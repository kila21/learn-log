import type { AppData } from '../types'
import { shiftKey, todayKey } from './date'

/** Number of study actions on each day (chapters + challenges + words added). */
export type StudyData = Pick<AppData, 'logs' | 'challenges' | 'words'>

export function activityByDay(data: StudyData): Map<string, number> {
  const map = new Map<string, number>()
  const add = (key: string, n: number) => map.set(key, (map.get(key) ?? 0) + n)
  for (const log of data.logs) add(log.date, Math.max(1, log.chapters.length))
  for (const c of data.challenges) add(c.date, 1)
  for (const w of data.words) add(w.addedAt, 1)
  return map
}

export interface Streaks {
  current: number
  best: number
}

export function computeStreaks(days: Set<string>): Streaks {
  if (days.size === 0) return { current: 0, best: 0 }

  // Current: count back from today (or from yesterday, if today is not done yet).
  const today = todayKey()
  let cursor = days.has(today) ? today : shiftKey(today, -1)
  let current = 0
  while (days.has(cursor)) {
    current++
    cursor = shiftKey(cursor, -1)
  }

  // Best: longest run of consecutive days.
  const sorted = [...days].sort()
  let best = 0
  let run = 0
  let prev: string | null = null
  for (const key of sorted) {
    run = prev !== null && shiftKey(prev, 1) === key ? run + 1 : 1
    best = Math.max(best, run)
    prev = key
  }
  return { current, best: Math.max(best, current) }
}

export interface Totals {
  chapters: number
  minutes: number
  solved: number
  challenges: number
  words: number
  learned: number
}

export function computeTotals(data: StudyData): Totals {
  return {
    chapters: data.logs.reduce((s, l) => s + l.chapters.length, 0),
    minutes: data.logs.reduce((s, l) => s + l.minutes, 0),
    solved: data.challenges.filter((c) => c.status === 'solved').length,
    challenges: data.challenges.length,
    words: data.words.length,
    learned: data.words.filter((w) => w.status === 'learned').length,
  }
}
