/**
 * Spaced repetition (Leitner boxes). Every word has two cards:
 * recognize (English → Georgian) and recall (Georgian → English), each with its own schedule.
 */
import type { CardState, Direction, ReviewState, Word, WordStatus } from '../types'
import { shiftKey, todayKey } from './date'

/** Days until the next review, by box. A right answer moves the card one box up. */
export const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30, 60, 120] as const
export const MAX_BOX = INTERVAL_DAYS.length - 1
/** Both cards at this box or higher = the word is "learned". */
export const LEARNED_BOX = 3

export interface CardRef {
  wordId: string
  dir: Direction
}

export const cardKey = (c: CardRef): string => `${c.wordId}:${c.dir}`

export function intervalFor(box: number): number {
  return INTERVAL_DAYS[Math.min(Math.max(box, 0), MAX_BOX)] ?? 0
}

export function newCard(due: string): CardState {
  return { box: 0, due, correct: 0, wrong: 0 }
}

export function newReview(today = todayKey()): ReviewState {
  return { recognize: newCard(today) }
}

export function cardOf(word: Word, dir: Direction): CardState | undefined {
  return dir === 'recognize' ? word.review.recognize : word.review.recall
}

export function isDue(card: CardState | undefined, today = todayKey()): card is CardState {
  return card !== undefined && card.due <= today
}

export function deriveStatus(review: ReviewState): WordStatus {
  const { recognize, recall } = review
  if (!recognize.lastReviewed && !recall?.lastReviewed) return 'new'
  if (recognize.box >= LEARNED_BOX && recall && recall.box >= LEARNED_BOX) return 'learned'
  return 'learning'
}

/** Applies one answer to one card and returns the updated word. */
export function answerCard(word: Word, dir: Direction, knew: boolean, today = todayKey()): Word {
  const card = cardOf(word, dir)
  if (!card) return word
  const wasDue = card.due <= today
  const tomorrow = shiftKey(today, 1)

  let next: CardState
  if (!knew) {
    next = { ...card, box: 0, due: tomorrow, wrong: card.wrong + 1, lastReviewed: today }
  } else if (wasDue) {
    const box = Math.min(card.box + 1, MAX_BOX)
    next = { ...card, box, due: shiftKey(today, intervalFor(box)), correct: card.correct + 1, lastReviewed: today }
  } else {
    // Practicing ahead of time: count it, but don't push the schedule further out.
    next = { ...card, correct: card.correct + 1, lastReviewed: today }
  }

  const review: ReviewState =
    dir === 'recognize'
      ? {
          recognize: next,
          // First right answer unlocks the recall card (from tomorrow, so new words don't double the work today).
          recall: word.review.recall ?? (knew ? newCard(tomorrow) : undefined),
        }
      : { ...word.review, recall: next }

  return { ...word, review, status: deriveStatus(review) }
}

/** Used by the status chips in word details. */
export function setStatusManually(word: Word, status: WordStatus, today = todayKey()): Word {
  const { recognize, recall } = word.review
  if (status === 'new') {
    return {
      ...word,
      status,
      review: { recognize: { ...newCard(today), correct: recognize.correct, wrong: recognize.wrong } },
    }
  }
  if (status === 'learned') {
    const lift = (c: CardState): CardState =>
      c.box >= LEARNED_BOX ? c : { ...c, box: LEARNED_BOX, due: shiftKey(today, intervalFor(LEARNED_BOX)) }
    return { ...word, status, review: { recognize: lift(recognize), recall: lift(recall ?? newCard(today)) } }
  }
  return { ...word, status }
}

/** All due cards, most overdue first; recognize before recall for the same word. */
export function dueCards(words: Word[], today = todayKey()): CardRef[] {
  const items: Array<CardRef & { due: string }> = []
  for (const w of words) {
    if (isDue(w.review.recognize, today)) items.push({ wordId: w.id, dir: 'recognize', due: w.review.recognize.due })
    if (isDue(w.review.recall, today)) items.push({ wordId: w.id, dir: 'recall', due: w.review.recall.due })
  }
  items.sort((a, b) => a.due.localeCompare(b.due) || (a.dir === b.dir ? 0 : a.dir === 'recognize' ? -1 : 1))
  return items.map(({ wordId, dir }) => ({ wordId, dir }))
}

/** Number of words with at least one due card. */
export function dueWordCount(words: Word[], today = todayKey()): number {
  return words.filter((w) => isDue(w.review.recognize, today) || isDue(w.review.recall, today)).length
}

/** Earliest due date after today, or undefined if there are no cards. */
export function nextReviewDate(words: Word[], today = todayKey()): string | undefined {
  let next: string | undefined
  for (const w of words) {
    for (const c of [w.review.recognize, w.review.recall]) {
      if (c && c.due > today && (next === undefined || c.due < next)) next = c.due
    }
  }
  return next
}

/** Weak cards (low box, many misses) get a higher weight. */
export function weightOf(card: CardState): number {
  return Math.max(1, 1 + (LEARNED_BOX + 1 - card.box) + 2 * card.wrong - card.correct)
}

/**
 * Cards for a "practice more" session: weighted random pick without repeats.
 * `dir` 'both' uses every unlocked card.
 */
export function buildPractice(words: Word[], dir: Direction | 'both', size: number): CardRef[] {
  const pool: Array<{ ref: CardRef; weight: number }> = []
  for (const w of words) {
    for (const d of ['recognize', 'recall'] as const) {
      if (dir !== 'both' && dir !== d) continue
      const card = cardOf(w, d)
      if (card) pool.push({ ref: { wordId: w.id, dir: d }, weight: weightOf(card) })
    }
  }
  const result: CardRef[] = []
  while (pool.length > 0 && result.length < size) {
    const total = pool.reduce((s, p) => s + p.weight, 0)
    let r = Math.random() * total
    let index = pool.length - 1
    for (let i = 0; i < pool.length; i++) {
      r -= pool[i]?.weight ?? 0
      if (r <= 0) {
        index = i
        break
      }
    }
    const [picked] = pool.splice(index, 1)
    if (picked) result.push(picked.ref)
  }
  return result
}

/** Moves a recall card away from the recognize card of the same word, so the answer isn't fresh in mind. */
export function spreadPairs(cards: CardRef[]): CardRef[] {
  const out = [...cards]
  for (let i = 1; i < out.length; i++) {
    const prev = out[i - 1]
    const cur = out[i]
    if (prev && cur && prev.wordId === cur.wordId) {
      const j = out.findIndex((c, k) => k > i && c.wordId !== cur.wordId)
      if (j !== -1) {
        const swap = out[j] as CardRef
        out[j] = cur
        out[i] = swap
      }
    }
  }
  return out
}
