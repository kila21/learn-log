import { supabase } from '../lib/supabase'
import { DEFAULT_SETTINGS, type Settings } from '../types'
import { check } from './errors'

/** The user's settings, or the defaults if they never saved any. */
export async function fetchSettings(): Promise<Settings> {
  const { data, error } = await supabase.from('user_settings').select('daily_word_count, auto_speak').maybeSingle()
  check(error)
  return data ? { dailyCount: data.daily_word_count, autoSpeak: data.auto_speak } : { ...DEFAULT_SETTINGS }
}

export async function saveSettings(s: Settings): Promise<void> {
  const { error } = await supabase
    .from('user_settings')
    .upsert({ daily_word_count: s.dailyCount, auto_speak: s.autoSpeak }, { onConflict: 'user_id' })
  check(error)
}
