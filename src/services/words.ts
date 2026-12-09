import { supabase } from '../lib/supabase'
import type { Tables } from '../lib/database.types'
import type { CardState, Direction, ReviewState, Word } from '../types'
import { newCard } from '../lib/srs'
import { check } from './errors'

type ReviewRow = Tables<'word_reviews'>
type WordRow = Tables<'words'> & { word_reviews: ReviewRow[] }

/** Review card as sent to the save_word function (a type alias, so it fits the Json type). */
export type ReviewPayload = {
  direction: Direction
  box: number
  due_on: string
  correct: number
  wrong: number
  last_reviewed_on: string | null
}

function toCard(r: ReviewRow): CardState {
  return {
    box: r.box,
    due: r.due_on,
    correct: r.correct,
    wrong: r.wrong,
    ...(r.last_reviewed_on ? { lastReviewed: r.last_reviewed_on } : {}),
  }
}

export function toWord(row: WordRow): Word {
  const recognize = row.word_reviews.find((r) => r.direction === 'recognize')
  const recall = row.word_reviews.find((r) => r.direction === 'recall')
  return {
    id: row.id,
    english: row.english,
    georgian: row.georgian,
    examples: row.examples,
    note: row.note,
    tags: row.tags,
    addedAt: row.added_on,
    status: row.status,
    review: {
      recognize: recognize ? toCard(recognize) : newCard(row.added_on),
      ...(recall ? { recall: toCard(recall) } : {}),
    },
  }
}

export function toReviewPayload(review: ReviewState): ReviewPayload[] {
  const cards: Array<[Direction, CardState | undefined]> = [
    ['recognize', review.recognize],
    ['recall', review.recall],
  ]
  return cards
    .filter((entry): entry is [Direction, CardState] => entry[1] !== undefined)
    .map(([direction, c]) => ({
      direction,
      box: c.box,
      due_on: c.due,
      correct: c.correct,
      wrong: c.wrong,
      last_reviewed_on: c.lastReviewed ?? null,
    }))
}

export async function fetchWords(): Promise<Word[]> {
  const { data, error } = await supabase
    .from('words')
    .select('*, word_reviews(*)')
    .order('added_on', { ascending: false })
    .order('created_at', { ascending: false })
  check(error)
  return (data ?? []).map(toWord)
}

/** Creates or updates a word and its review cards in one transaction. */
export async function saveWord(word: Word): Promise<void> {
  const { error } = await supabase.rpc('save_word', {
    p_word: {
      id: word.id,
      english: word.english,
      georgian: word.georgian,
      examples: word.examples,
      note: word.note,
      tags: word.tags,
      added_on: word.addedAt,
      status: word.status,
    },
    p_reviews: toReviewPayload(word.review),
  })
  check(error)
}

export async function deleteWord(id: string): Promise<void> {
  const { error } = await supabase.from('words').delete().eq('id', id)
  check(error)
}
