import type { AppData } from '../types'
import { parseAppData } from './validate'

export const DATA_KEY = 'learnlog:v1'
export const THEME_KEY = 'learnlog:theme'

/** Returns saved data, or null on first run / broken data. */
export function loadData(): AppData | null {
  try {
    const raw = localStorage.getItem(DATA_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    return parseAppData(parsed)
  } catch {
    return null
  }
}

export function saveData(data: AppData): void {
  try {
    const json = JSON.stringify(data)
    // Skip identical writes, so two open tabs do not ping-pong updates.
    if (localStorage.getItem(DATA_KEY) !== json) localStorage.setItem(DATA_KEY, json)
  } catch (err) {
    console.error('Could not save data', err)
  }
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
