import {
  DAILY_MAX,
  DAILY_MIN,
  DEFAULT_SETTINGS,
  type AppData,
  type CardState,
  type Challenge,
  type Chapter,
  type DailyPick,
  type LogEntry,
  type ReviewState,
  type Settings,
  type Word,
  type WordStatus,
} from '../types'
import { LEARNED_BOX, MAX_BOX, intervalFor, newCard } from './srs'
import { shiftKey, todayKey } from './date'

type Obj = Record<string, unknown>

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isOptStr = (v: unknown): boolean => v === undefined || isStr(v)
const isOptBool = (v: unknown): boolean => v === undefined || typeof v === 'boolean'
const isStrArr = (v: unknown): v is string[] => Array.isArray(v) && v.every(isStr)
const isDateKey = (v: unknown): v is string => isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v)
const oneOf = <T extends string>(v: unknown, opts: readonly T[]): v is T => isStr(v) && (opts as readonly string[]).includes(v)

function isChapter(v: unknown): v is Chapter {
  return isObj(v) && isStr(v.id) && isStr(v.title) && isOptStr(v.url)
}

function isLog(v: unknown): v is LogEntry {
  return (
    isObj(v) && isStr(v.id) && isDateKey(v.date) && Array.isArray(v.chapters) && v.chapters.every(isChapter) &&
    isNum(v.minutes) && isStr(v.note) && isOptBool(v.sample)
  )
}

function isChallenge(v: unknown): v is Challenge {
  return (
    isObj(v) && isStr(v.id) && isDateKey(v.date) && isStr(v.name) &&
    oneOf(v.platform, ['exercism', 'codewars', 'jsinfo'] as const) &&
    isStr(v.difficulty) && isStr(v.url) && oneOf(v.status, ['solved', 'stuck', 'redo'] as const) && isOptBool(v.sample)
  )
}

function isCard(v: unknown): v is CardState {
  return (
    isObj(v) && isNum(v.box) && v.box >= 0 && v.box <= MAX_BOX && isDateKey(v.due) &&
    isNum(v.correct) && isNum(v.wrong) && (v.lastReviewed === undefined || isDateKey(v.lastReviewed))
  )
}

/** Review data before spaced repetition: { correct, wrong, streak, lastReviewed }. */
function isOldReview(v: unknown): v is { correct: number; wrong: number; streak: number; lastReviewed?: string } {
  return isObj(v) && isNum(v.correct) && isNum(v.wrong) && isNum(v.streak) && isOptStr(v.lastReviewed)
}

function parseReview(v: unknown, status: WordStatus): ReviewState | null {
  if (isObj(v) && isCard(v.recognize) && (v.recall === undefined || isCard(v.recall))) {
    return v.recall ? { recognize: v.recognize, recall: v.recall } : { recognize: v.recognize }
  }
  if (!isOldReview(v)) return null
  // Migrate: place the word in a box that matches its old status.
  const today = todayKey()
  const box = status === 'learned' ? LEARNED_BOX : status === 'learning' ? 1 : 0
  const due = status === 'learned' ? shiftKey(today, intervalFor(LEARNED_BOX)) : today
  const recognize: CardState = {
    box,
    due,
    correct: v.correct,
    wrong: v.wrong,
    ...(v.lastReviewed && isDateKey(v.lastReviewed) ? { lastReviewed: v.lastReviewed } : {}),
  }
  if (box === 0) return { recognize }
  return { recognize, recall: { ...newCard(due), box: status === 'learned' ? LEARNED_BOX : 0 } }
}

/** Returns a valid word (migrating old review data), or null. */
function parseWord(v: unknown): Word | null {
  if (!isObj(v)) return null
  const { id, english, georgian, examples, note, tags, addedAt, status, sample } = v
  if (
    !isStr(id) || !isStr(english) || !isStr(georgian) || !isStrArr(examples) || !isStr(note) || !isStrArr(tags) ||
    !isDateKey(addedAt) || !oneOf(status, ['new', 'learning', 'learned'] as const) || !isOptBool(sample)
  ) {
    return null
  }
  const review = parseReview(v.review, status)
  if (!review) return null
  return { id, english, georgian, examples, note, tags, addedAt, status, review, ...(sample === true ? { sample } : {}) }
}

function isDaily(v: unknown): v is DailyPick {
  return isObj(v) && isDateKey(v.date) && isStrArr(v.words)
}

function parseSettings(v: unknown): Settings {
  const count = isObj(v) && isNum(v.dailyCount) ? Math.round(v.dailyCount) : DEFAULT_SETTINGS.dailyCount
  const autoSpeak = isObj(v) && typeof v.autoSpeak === 'boolean' ? v.autoSpeak : DEFAULT_SETTINGS.autoSpeak
  return { dailyCount: Math.min(DAILY_MAX, Math.max(DAILY_MIN, count)), autoSpeak }
}

/**
 * Checks saved or imported data and fills in fields that older versions did not have.
 * Returns null if the data is not a valid Learn Log backup.
 */
export function parseAppData(v: unknown): AppData | null {
  if (!isObj(v) || v.version !== 1) return null
  const { logs, challenges } = v
  if (!Array.isArray(logs) || !logs.every(isLog)) return null
  if (!Array.isArray(challenges) || !challenges.every(isChallenge)) return null
  if (!Array.isArray(v.words)) return null
  const words: Word[] = []
  for (const raw of v.words) {
    const word = parseWord(raw)
    if (!word) return null
    words.push(word)
  }
  if (v.knownWords !== undefined && !isStrArr(v.knownWords)) return null
  if (v.daily !== undefined && !isDaily(v.daily)) return null
  return {
    version: 1,
    logs,
    challenges,
    words,
    knownWords: isStrArr(v.knownWords) ? v.knownWords : [],
    settings: parseSettings(v.settings),
    ...(isDaily(v.daily) ? { daily: v.daily } : {}),
  }
}
