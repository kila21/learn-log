import { supabase } from '../lib/supabase'
import type { Tables } from '../lib/database.types'
import type { Challenge } from '../types'
import { check } from './errors'

export function toChallenge(row: Tables<'challenges'>): Challenge {
  return {
    id: row.id,
    date: row.done_on,
    name: row.name,
    platform: row.platform,
    difficulty: row.difficulty,
    url: row.url,
    status: row.status,
  }
}

export async function fetchChallenges(): Promise<Challenge[]> {
  const { data, error } = await supabase
    .from('challenges')
    .select('*')
    .order('done_on', { ascending: false })
    .order('created_at', { ascending: false })
  check(error)
  return (data ?? []).map(toChallenge)
}

export async function saveChallenge(c: Challenge): Promise<void> {
  const { error } = await supabase.from('challenges').upsert({
    id: c.id,
    done_on: c.date,
    name: c.name,
    platform: c.platform,
    difficulty: c.difficulty,
    url: c.url,
    status: c.status,
  })
  check(error)
}

export async function deleteChallenge(id: string): Promise<void> {
  const { error } = await supabase.from('challenges').delete().eq('id', id)
  check(error)
}
