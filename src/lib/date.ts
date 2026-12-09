/** Local date key in the form YYYY-MM-DD. */
export function toKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function todayKey(): string {
  return toKey(new Date())
}

/** Parse YYYY-MM-DD as a local date (not UTC). */
export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1)
}

export function addDays(d: Date, n: number): Date {
  const copy = new Date(d)
  copy.setDate(copy.getDate() + n)
  return copy
}

export function shiftKey(key: string, n: number): string {
  return toKey(addDays(fromKey(key), n))
}

export function formatDay(key: string): string {
  const today = todayKey()
  if (key === today) return 'Today'
  if (key === shiftKey(today, -1)) return 'Yesterday'
  if (key === shiftKey(today, 1)) return 'Tomorrow'
  const d = fromKey(key)
  const sameYear = d.getFullYear() === new Date().getFullYear()
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}

export function formatShort(key: string): string {
  return fromKey(key).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
