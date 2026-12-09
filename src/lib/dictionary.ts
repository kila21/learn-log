/**
 * Client for the Free Dictionary API (https://dictionaryapi.dev), with a localStorage cache.
 */

export interface DictMeaning {
  partOfSpeech: string
  definition: string
}

export interface DictEntry {
  word: string
  phonetic?: string
  audio?: string
  meanings: DictMeaning[]
  examples: string[]
}

export type DictResult = { status: 'ok'; entry: DictEntry } | { status: 'notfound' }

const CACHE_KEY = 'learnlog:dict:v1'
const API = 'https://api.dictionaryapi.dev/api/v2/entries/en/'
/** "No result" answers are cached for a week, then asked again. */
const NOT_FOUND_TTL = 7 * 24 * 60 * 60 * 1000

/* ---------- Parsing (the API is untyped JSON) ---------- */

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

export function parseEntries(word: string, json: unknown): DictEntry | null {
  const entries = arr(json).filter(isObj)
  if (entries.length === 0) return null

  let phonetic: string | undefined
  const audios: string[] = []
  const meanings: DictMeaning[] = []
  const examples: string[] = []

  for (const entry of entries) {
    phonetic ??= str(entry.phonetic)
    for (const p of arr(entry.phonetics).filter(isObj)) {
      phonetic ??= str(p.text)
      const audio = str(p.audio)
      if (audio) audios.push(audio.startsWith('//') ? `https:${audio}` : audio)
    }
    for (const m of arr(entry.meanings).filter(isObj)) {
      const partOfSpeech = str(m.partOfSpeech) ?? ''
      const defs = arr(m.definitions).filter(isObj)
      const first = defs.map((d) => str(d.definition)).find((d) => d !== undefined)
      if (first && !meanings.some((x) => x.partOfSpeech === partOfSpeech)) meanings.push({ partOfSpeech, definition: first })
      for (const d of defs) {
        const ex = str(d.example)
        if (ex && !examples.includes(ex)) examples.push(ex)
      }
    }
  }

  if (meanings.length === 0) return null
  // Prefer US audio, then UK, then any.
  const audio = audios.find((a) => a.includes('-us.')) ?? audios.find((a) => a.includes('-uk.')) ?? audios[0]
  return { word, phonetic, audio, meanings: meanings.slice(0, 3), examples: examples.slice(0, 2) }
}

/* ---------- Cache ---------- */

function readCache(): Obj {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : {}
    return isObj(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

function isEntry(v: unknown): v is DictEntry {
  return (
    isObj(v) && typeof v.word === 'string' &&
    Array.isArray(v.meanings) && v.meanings.every((m) => isObj(m) && typeof m.definition === 'string' && typeof m.partOfSpeech === 'string') &&
    Array.isArray(v.examples) && v.examples.every((e) => typeof e === 'string') &&
    (v.phonetic === undefined || typeof v.phonetic === 'string') &&
    (v.audio === undefined || typeof v.audio === 'string')
  )
}

function writeCache(word: string, result: DictResult): void {
  try {
    const cache = readCache()
    cache[word] = { ...result, at: Date.now() }
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache))
  } catch {
    /* Storage full or blocked: the app still works without the cache. */
  }
}

export function getCached(word: string): DictResult | undefined {
  const item = readCache()[word.toLowerCase()]
  if (!isObj(item) || typeof item.at !== 'number') return undefined
  if (item.status === 'notfound') return Date.now() - item.at < NOT_FOUND_TTL ? { status: 'notfound' } : undefined
  if (item.status === 'ok' && isEntry(item.entry)) return { status: 'ok', entry: item.entry }
  return undefined
}

/* ---------- Fetch ---------- */

const inFlight = new Map<string, Promise<DictResult>>()

/** Looks a word up. Network or server errors throw (and are not cached); "no result" is cached. */
export function lookup(word: string): Promise<DictResult> {
  const key = word.toLowerCase()
  const cached = getCached(key)
  if (cached) return Promise.resolve(cached)
  const running = inFlight.get(key)
  if (running) return running

  const request = (async (): Promise<DictResult> => {
    const res = await fetch(API + encodeURIComponent(key))
    if (res.status === 404) {
      const result: DictResult = { status: 'notfound' }
      writeCache(key, result)
      return result
    }
    if (!res.ok) throw new Error(`Dictionary error ${res.status}`)
    const entry = parseEntries(key, await res.json())
    const result: DictResult = entry ? { status: 'ok', entry } : { status: 'notfound' }
    writeCache(key, result)
    return result
  })().finally(() => inFlight.delete(key))

  inFlight.set(key, request)
  return request
}
