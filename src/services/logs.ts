import { supabase } from '../lib/supabase'
import type { Tables } from '../lib/database.types'
import type { LogEntry } from '../types'
import { check } from './errors'

type LogRow = Tables<'log_entries'> & { chapters: Tables<'chapters'>[] }

export function toLogEntry(row: LogRow): LogEntry {
  return {
    id: row.id,
    date: row.study_date,
    minutes: row.minutes,
    note: row.note,
    chapters: [...row.chapters]
      .sort((a, b) => a.position - b.position)
      .map((c) => ({ id: c.id, title: c.title, ...(c.url ? { url: c.url } : {}) })),
  }
}

export async function fetchLogEntries(): Promise<LogEntry[]> {
  const { data, error } = await supabase
    .from('log_entries')
    .select('*, chapters(*)')
    .order('study_date', { ascending: false })
    .order('created_at', { ascending: false })
  check(error)
  return (data ?? []).map(toLogEntry)
}

/** Creates or updates an entry and its chapters in one transaction. */
export async function saveLogEntry(log: LogEntry): Promise<void> {
  const { error } = await supabase.rpc('save_log_entry', {
    p_id: log.id,
    p_study_date: log.date,
    p_minutes: log.minutes,
    p_note: log.note,
    p_chapters: log.chapters.map((c) => ({ id: c.id, title: c.title, url: c.url ?? null })),
  })
  check(error)
}

export async function deleteLogEntry(id: string): Promise<void> {
  const { error } = await supabase.from('log_entries').delete().eq('id', id)
  check(error)
}
