import { supabase } from '../lib/supabase'
import { check } from './errors'

/* ---------- Known words ("I know it") ---------- */

export async function fetchKnownWords(): Promise<string[]> {
  const { data, error } = await supabase.from('known_words').select('word').order('created_at')
  check(error)
  return (data ?? []).map((r) => r.word)
}

export async function addKnownWord(word: string): Promise<void> {
  const { error } = await supabase
    .from('known_words')
    .upsert({ word: word.toLowerCase() }, { onConflict: 'user_id,word', ignoreDuplicates: true })
  check(error)
}

export async function removeKnownWord(word: string): Promise<void> {
  const { error } = await supabase.from('known_words').delete().eq('word', word.toLowerCase())
  check(error)
}

export async function clearKnownWords(): Promise<void> {
  // A filter is required for delete; RLS limits it to the user's own rows.
  const { error } = await supabase.from('known_words').delete().not('id', 'is', null)
  check(error)
}

/* ---------- Daily picks ---------- */

export async function fetchDailyPick(date: string): Promise<string[] | null> {
  const { data, error } = await supabase.from('daily_picks').select('words').eq('pick_date', date).maybeSingle()
  check(error)
  return data ? data.words : null
}

export async function saveDailyPick(date: string, words: string[]): Promise<void> {
  const { error } = await supabase.from('daily_picks').upsert({ pick_date: date, words }, { onConflict: 'user_id,pick_date' })
  check(error)
}
