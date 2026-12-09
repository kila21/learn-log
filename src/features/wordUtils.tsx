import { Fragment } from 'react'
import type { WordStatus } from '../types'
import type { Tone } from '../components/ui'

export const STATUS_TONE: Record<WordStatus, Tone> = { new: 'sky', learning: 'amber', learned: 'emerald' }

export const DEFAULT_TAGS = ['programming', 'grammar', 'writing', 'phrasal verb', 'idiom']

export function cambridgeUrl(word: string): string {
  const slug = word.trim().toLowerCase().replace(/\s+/g, '-')
  return `https://dictionary.cambridge.org/dictionary/english/${encodeURIComponent(slug)}`
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Matches the word and simple forms (-s, -ed, -ing …) at a word start. Has one capture group. */
function wordPattern(word: string): RegExp | null {
  const w = word.trim()
  return w ? new RegExp(`(\\b${escapeRegExp(w)}\\w*)`, 'gi') : null
}

/**
 * Hides the word in a sentence ("I ___ it"), for recall cards.
 * Returns null if the word is not found, so the sentence would give the answer away or not help.
 */
export function maskWord(text: string, word: string): string | null {
  const re = wordPattern(word)
  if (!re) return null
  const masked = text.replace(re, '_____')
  return masked === text ? null : masked
}

/** Shows a sentence with the word (and simple forms like -s, -ed, -ing) highlighted. */
export function Highlight({ text, word }: { text: string; word: string }) {
  const re = wordPattern(word)
  if (!re) return <>{text}</>
  const parts = text.split(re)
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="rounded bg-teal-400/20 px-0.5 font-medium text-inherit">
            {part}
          </mark>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  )
}
