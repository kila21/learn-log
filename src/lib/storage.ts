import type { AppData } from '../types'
import { parseAppData } from './validate'

/** Where the app kept all data before the move to Supabase. Only read for the one-time import. */
export const LEGACY_DATA_KEY = 'learnlog:v1'
export const THEME_KEY = 'learnlog:theme'

/** The old localStorage data, or null if there is none (or it is broken). */
export function loadLegacyData(): AppData | null {
  try {
    const raw = localStorage.getItem(LEGACY_DATA_KEY)
    if (!raw) return null
    return parseAppData(JSON.parse(raw) as unknown)
  } catch {
    return null
  }
}

export function clearLegacyData(): void {
  localStorage.removeItem(LEGACY_DATA_KEY)
}

export function downloadJson(data: AppData, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/** Reads a backup file chosen by the user. Throws a friendly error if it is not a Learn Log backup. */
export async function readBackupFile(file: File): Promise<AppData> {
  let parsed: unknown
  try {
    parsed = JSON.parse(await file.text())
  } catch {
    throw new Error('This file is not valid JSON.')
  }
  const data = parseAppData(parsed)
  if (!data) throw new Error('This file is not a Learn Log backup.')
  return data
}
