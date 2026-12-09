import { NGSL } from '../data/ngsl'

/**
 * The NGSL has no CEFR levels, only frequency ranks. As an approximation of B1–B2 we skip
 * the most frequent (very basic, A1–A2) words and pick from rank MIN_RANK + 1 to the end.
 */
export const MIN_RANK = 800

const rankMap = new Map<string, number>(NGSL.map((w, i) => [w.toLowerCase(), i + 1]))

export function ngslRank(word: string): number | undefined {
  return rankMap.get(word.toLowerCase())
}

/** FNV-1a: turns the date string into a 32-bit seed. */
function hash(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** Small seeded random number generator (mulberry32). */
function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

let cachedOrder: { date: string; order: string[] } | null = null

/** All candidate words in a fixed random order for this date. Same date = same order. */
export function dailyOrder(date: string): string[] {
  if (cachedOrder?.date === date) return cachedOrder.order
  const order = NGSL.slice(MIN_RANK).map((w) => w.toLowerCase())
  const rand = mulberry32(hash(`learnlog:${date}`))
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    const tmp = order[i]
    order[i] = order[j] as string
    order[j] = tmp as string
  }
  cachedOrder = { date, order }
  return order
}

/**
 * Picks `count` words for the date. Words in `keep` stay first (today's earlier pick),
 * then new words are added in the date's order, skipping `excluded` ones.
 */
export function pickDaily(date: string, count: number, excluded: Set<string>, keep: readonly string[] = []): string[] {
  const result = keep.slice(0, count)
  for (const word of dailyOrder(date)) {
    if (result.length >= count) break
    if (!excluded.has(word) && !result.includes(word)) result.push(word)
  }
  return result
}

export function googleTranslateUrl(text: string): string {
  return `https://translate.google.com/?sl=en&tl=ka&text=${encodeURIComponent(text)}&op=translate`
}
