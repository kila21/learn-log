import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import type { AppData, Challenge, Chapter, DailyPick, LogEntry, Settings, Word } from '../types'
import { DATA_KEY, loadData, saveData } from '../lib/storage'
import { createSampleData, emptyData } from '../lib/seed'
import { todayKey } from '../lib/date'
import { uid } from '../lib/id'

type Action =
  | { type: 'log/upsert'; log: LogEntry }
  | { type: 'log/delete'; id: string }
  | { type: 'log/addChapter'; date: string; chapter: Omit<Chapter, 'id'>; minutes: number }
  | { type: 'challenge/upsert'; challenge: Challenge }
  | { type: 'challenge/delete'; id: string }
  | { type: 'word/upsert'; word: Word }
  | { type: 'word/delete'; id: string }
  | { type: 'word/patch'; word: Word }
  | { type: 'known/add'; word: string }
  | { type: 'known/remove'; word: string }
  | { type: 'known/clear' }
  | { type: 'settings/update'; patch: Partial<Settings> }
  | { type: 'daily/set'; daily: DailyPick }
  | { type: 'data/clearSamples' }
  | { type: 'data/replace'; data: AppData }

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  const exists = list.some((x) => x.id === item.id)
  return exists ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list]
}

/** Strip the sample flag so edited sample items are kept when samples are cleared. */
function own<T extends { sample?: boolean }>(item: T): T {
  const { sample: _sample, ...rest } = item
  return rest as T
}

function reducer(state: AppData, action: Action): AppData {
  switch (action.type) {
    case 'log/upsert':
      return { ...state, logs: upsert(state.logs, own(action.log)) }
    case 'log/delete':
      return { ...state, logs: state.logs.filter((l) => l.id !== action.id) }
    case 'log/addChapter': {
      const chapter: Chapter = { id: uid(), ...action.chapter }
      const existing = state.logs.find((l) => l.date === action.date && !l.sample)
      if (existing) {
        const updated: LogEntry = {
          ...existing,
          chapters: [...existing.chapters, chapter],
          minutes: existing.minutes + action.minutes,
        }
        return { ...state, logs: upsert(state.logs, updated) }
      }
      const log: LogEntry = { id: uid(), date: action.date, chapters: [chapter], minutes: action.minutes, note: '' }
      return { ...state, logs: [log, ...state.logs] }
    }
    case 'challenge/upsert':
      return { ...state, challenges: upsert(state.challenges, own(action.challenge)) }
    case 'challenge/delete':
      return { ...state, challenges: state.challenges.filter((c) => c.id !== action.id) }
    case 'word/upsert':
      return { ...state, words: upsert(state.words, own(action.word)) }
    case 'word/patch':
      return { ...state, words: state.words.map((w) => (w.id === action.word.id ? action.word : w)) }
    case 'word/delete':
      return { ...state, words: state.words.filter((w) => w.id !== action.id) }
    case 'known/add': {
      const word = action.word.toLowerCase()
      return state.knownWords.includes(word) ? state : { ...state, knownWords: [...state.knownWords, word] }
    }
    case 'known/remove':
      return { ...state, knownWords: state.knownWords.filter((w) => w !== action.word.toLowerCase()) }
    case 'known/clear':
      return { ...state, knownWords: [] }
    case 'settings/update':
      return { ...state, settings: { ...state.settings, ...action.patch } }
    case 'daily/set':
      return { ...state, daily: action.daily }
    case 'data/clearSamples':
      return {
        ...state,
        logs: state.logs.filter((l) => !l.sample),
        challenges: state.challenges.filter((c) => !c.sample),
        words: state.words.filter((w) => !w.sample),
      }
    case 'data/replace':
      return action.data
  }
}

interface DataApi {
  data: AppData
  hasSamples: boolean
  saveLog: (log: LogEntry) => void
  deleteLog: (id: string) => void
  addChapterToday: (chapter: Omit<Chapter, 'id'>, minutes: number) => void
  saveChallenge: (c: Challenge) => void
  deleteChallenge: (id: string) => void
  saveWord: (w: Word) => void
  /** Update a word without removing its sample flag (used by review mode). */
  updateWordSilently: (w: Word) => void
  deleteWord: (id: string) => void
  markKnown: (word: string) => void
  unmarkKnown: (word: string) => void
  clearKnown: () => void
  updateSettings: (patch: Partial<Settings>) => void
  setDaily: (daily: DailyPick) => void
  clearSamples: () => void
  replaceAll: (data: AppData) => void
  resetAll: () => void
}

const DataContext = createContext<DataApi | null>(null)

function init(): AppData {
  return loadData() ?? createSampleData()
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(reducer, undefined, init)

  useEffect(() => {
    saveData(data)
  }, [data])

  // Keep several open tabs in sync: take changes made in another tab.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== DATA_KEY) return
      const next = loadData()
      if (next) dispatch({ type: 'data/replace', data: next })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const api = useMemo<DataApi>(
    () => ({
      data,
      hasSamples:
        data.logs.some((l) => l.sample) || data.challenges.some((c) => c.sample) || data.words.some((w) => w.sample),
      saveLog: (log) => dispatch({ type: 'log/upsert', log }),
      deleteLog: (id) => dispatch({ type: 'log/delete', id }),
      addChapterToday: (chapter, minutes) => dispatch({ type: 'log/addChapter', date: todayKey(), chapter, minutes }),
      saveChallenge: (challenge) => dispatch({ type: 'challenge/upsert', challenge }),
      deleteChallenge: (id) => dispatch({ type: 'challenge/delete', id }),
      saveWord: (word) => dispatch({ type: 'word/upsert', word }),
      updateWordSilently: (word) => dispatch({ type: 'word/patch', word }),
      deleteWord: (id) => dispatch({ type: 'word/delete', id }),
      markKnown: (word) => dispatch({ type: 'known/add', word }),
      unmarkKnown: (word) => dispatch({ type: 'known/remove', word }),
      clearKnown: () => dispatch({ type: 'known/clear' }),
      updateSettings: (patch) => dispatch({ type: 'settings/update', patch }),
      setDaily: (daily) => dispatch({ type: 'daily/set', daily }),
      clearSamples: () => dispatch({ type: 'data/clearSamples' }),
      replaceAll: (next) => dispatch({ type: 'data/replace', data: next }),
      resetAll: () => dispatch({ type: 'data/replace', data: emptyData() }),
    }),
    [data],
  )

  return <DataContext.Provider value={api}>{children}</DataContext.Provider>
}

export function useData(): DataApi {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used inside <DataProvider>')
  return ctx
}
