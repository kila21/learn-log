export type Platform = 'exercism' | 'codewars' | 'jsinfo'
export type ChallengeStatus = 'solved' | 'stuck' | 'redo'
export type WordStatus = 'new' | 'learning' | 'learned'

export interface Chapter {
  id: string
  title: string
  url?: string
}

export interface LogEntry {
  id: string
  /** Local date, YYYY-MM-DD */
  date: string
  chapters: Chapter[]
  minutes: number
  note: string
  sample?: boolean
}

export interface Challenge {
  id: string
  date: string
  name: string
  platform: Platform
  difficulty: string
  url: string
  status: ChallengeStatus
  sample?: boolean
}

/** recognize = English → Georgian, recall = Georgian → English */
export type Direction = 'recognize' | 'recall'

/** Spaced-repetition state of one flashcard (Leitner box + due date). */
export interface CardState {
  box: number
  /** YYYY-MM-DD; the card is due on or after this date */
  due: string
  correct: number
  wrong: number
  lastReviewed?: string
}

export interface ReviewState {
  recognize: CardState
  /** Unlocked after the first correct English → Georgian answer. */
  recall?: CardState
}

export interface Word {
  id: string
  english: string
  georgian: string
  examples: string[]
  note: string
  tags: string[]
  addedAt: string
  status: WordStatus
  review: ReviewState
  sample?: boolean
}

export interface Settings {
  /** How many new words "Today's words" shows each day (5–10). */
  dailyCount: number
  /** Speak the English word automatically in review. */
  autoSpeak: boolean
}

export const DEFAULT_SETTINGS: Settings = { dailyCount: 7, autoSpeak: false }
export const DAILY_MIN = 5
export const DAILY_MAX = 10

/** The words picked for one day, so they stay the same all day. */
export interface DailyPick {
  date: string
  words: string[]
}

export interface AppData {
  version: 1
  logs: LogEntry[]
  challenges: Challenge[]
  words: Word[]
  /** Words marked "I know it" in Today's words (lowercase). They are never picked again. */
  knownWords: string[]
  settings: Settings
  daily?: DailyPick
}

export const PLATFORM_LABEL: Record<Platform, string> = {
  exercism: 'Exercism',
  codewars: 'Codewars',
  jsinfo: 'javascript.info task',
}

export const CHALLENGE_STATUS_LABEL: Record<ChallengeStatus, string> = {
  solved: 'Solved',
  stuck: 'Stuck',
  redo: 'Redo later',
}

export const WORD_STATUS_LABEL: Record<WordStatus, string> = {
  new: 'New',
  learning: 'Learning',
  learned: 'Learned',
}
