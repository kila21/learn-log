import { supabase } from '../lib/supabase'
import type { Json } from '../lib/database.types'
import type { AppData } from '../types'
import { todayKey } from '../lib/date'
import { check, ServiceError } from './errors'
import { fetchLogEntries } from './logs'
import { fetchChallenges } from './challenges'
import { fetchWords, toReviewPayload, type ReviewPayload } from './words'
import { fetchSettings } from './settings'
import { fetchDailyPick, fetchKnownWords } from './todayWords'

/* ---------- Payload for the import_data function (type aliases, so they fit Json) ---------- */

type ChapterPayload = { id: string; title: string; url: string | null }
type LogPayload = { id: string; study_date: string; minutes: number; note: string; chapters: ChapterPayload[] }
type ChallengePayload = { id: string; done_on: string; name: string; platform: string; difficulty: string; url: string; status: string }
type WordPayload = {
  id: string
  english: string
  georgian: string
  examples: string[]
  note: string
  tags: string[]
  added_on: string
  status: string
  reviews: ReviewPayload[]
}
export type ImportPayload = {
  logs: LogPayload[]
  challenges: ChallengePayload[]
  words: WordPayload[]
  known_words: string[]
  settings: { daily_word_count: number; auto_speak: boolean }
  daily_pick: { pick_date: string; words: string[] } | null
}

export type ImportCounts = {
  logs: number
  chapters: number
  challenges: number
  words: number
  reviews: number
  known_words: number
}

const newId = (): string => crypto.randomUUID()

/**
 * Turns app data (old localStorage data or a JSON backup) into the import payload.
 * Every item gets a new id, so importing never clashes with rows that already exist.
 * Example items from the old app (sample: true) are skipped.
 */
export function buildImportPayload(data: AppData): { payload: ImportPayload; skippedSamples: number } {
  const logs = data.logs.filter((l) => !l.sample)
  const challenges = data.challenges.filter((c) => !c.sample)
  const words = data.words.filter((w) => !w.sample)
  const skippedSamples = data.logs.length - logs.length + (data.challenges.length - challenges.length) + (data.words.length - words.length)

  return {
    skippedSamples,
    payload: {
      logs: logs.map((l) => ({
        id: newId(),
        study_date: l.date,
        minutes: l.minutes,
        note: l.note,
        chapters: l.chapters.filter((c) => c.title.trim()).map((c) => ({ id: newId(), title: c.title.trim(), url: c.url ?? null })),
      })),
      challenges: challenges.map((c) => ({
        id: newId(),
        done_on: c.date,
        name: c.name,
        platform: c.platform,
        difficulty: c.difficulty,
        url: c.url,
        status: c.status,
      })),
      words: words.map((w) => ({
        id: newId(),
        english: w.english,
        georgian: w.georgian,
        examples: w.examples,
        note: w.note,
        tags: w.tags,
        added_on: w.addedAt,
        status: w.status,
        reviews: toReviewPayload(w.review),
      })),
      known_words: [...new Set(data.knownWords.map((k) => k.toLowerCase()).filter(Boolean))],
      settings: { daily_word_count: data.settings.dailyCount, auto_speak: data.settings.autoSpeak },
      daily_pick: data.daily ? { pick_date: data.daily.date, words: data.daily.words } : null,
    },
  }
}

/** Counts of real (non-example) items, to decide whether old local data is worth importing. */
export function countItems(data: AppData): number {
  return data.logs.filter((l) => !l.sample).length + data.challenges.filter((c) => !c.sample).length + data.words.filter((w) => !w.sample).length
}

function isCounts(v: Json): v is ImportCounts {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return false
  return (['logs', 'chapters', 'challenges', 'words', 'reviews', 'known_words'] as const).every((k) => typeof v[k] === 'number')
}

/** Imports everything in one transaction: all or nothing. */
export async function importData(data: AppData, replace: boolean): Promise<{ counts: ImportCounts; skippedSamples: number }> {
  const { payload, skippedSamples } = buildImportPayload(data)
  const { data: result, error } = await supabase.rpc('import_data', { p_data: payload, p_replace: replace })
  check(error)
  if (result === null || !isCounts(result)) throw new ServiceError('The server sent an unexpected answer.')
  return { counts: result, skippedSamples }
}

/** Reads everything from the database in the backup (AppData) format. */
export async function exportData(): Promise<AppData> {
  const today = todayKey()
  const [logs, challenges, words, settings, knownWords, todayPick] = await Promise.all([
    fetchLogEntries(),
    fetchChallenges(),
    fetchWords(),
    fetchSettings(),
    fetchKnownWords(),
    fetchDailyPick(today),
  ])
  return {
    version: 1,
    logs,
    challenges,
    words,
    knownWords,
    settings,
    ...(todayPick ? { daily: { date: today, words: todayPick } } : {}),
  }
}

/** Deletes the user's logs, challenges, words, known words and daily picks (settings stay). */
export async function deleteAllData(): Promise<void> {
  const { error } = await supabase.rpc('import_data', { p_data: {}, p_replace: true })
  check(error)
}
