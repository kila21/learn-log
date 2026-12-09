import { DEFAULT_SETTINGS, type AppData, type Challenge, type LogEntry, type ReviewState, type Word } from '../types'
import { shiftKey, todayKey } from './date'
import { uid } from './id'

const JS = 'https://javascript.info/'

/** Example data for the first run. Every item has `sample: true` so it can be cleared in one click. */
export function createSampleData(): AppData {
  const t = todayKey()
  const d = (n: number) => shiftKey(t, -n)

  const ch = (title: string, slug: string) => ({ id: uid(), title, url: JS + slug })

  const logs: LogEntry[] = [
    { id: uid(), date: d(0), minutes: 35, note: 'Comparisons are tricky with null and undefined.', chapters: [ch('Comparisons', 'comparison')], sample: true },
    { id: uid(), date: d(1), minutes: 40, note: 'Remember: unary + converts to number.', chapters: [ch('Basic operators, maths', 'operators')], sample: true },
    { id: uid(), date: d(2), minutes: 30, note: '', chapters: [ch('Type Conversions', 'type-conversions')], sample: true },
    { id: uid(), date: d(3), minutes: 45, note: 'typeof null is "object" — a known bug in the language.', chapters: [ch('Data types', 'types'), ch('Interaction: alert, prompt, confirm', 'alert-prompt-confirm')], sample: true },
    { id: uid(), date: d(5), minutes: 30, note: '', chapters: [ch('Variables', 'variables')], sample: true },
    { id: uid(), date: d(6), minutes: 35, note: 'Always use "use strict" in old-style scripts.', chapters: [ch('Code structure', 'structure'), ch('The modern mode, "use strict"', 'strict-mode')], sample: true },
    { id: uid(), date: d(8), minutes: 25, note: 'Started the tutorial!', chapters: [ch('Hello, world!', 'hello-world')], sample: true },
  ]

  const cw = (q: string) => `https://www.codewars.com/kata/search/javascript?q=${encodeURIComponent(q)}`
  const challenges: Challenge[] = [
    { id: uid(), date: d(0), name: 'Vowel Count', platform: 'codewars', difficulty: '7 kyu', url: cw('Vowel Count'), status: 'solved', sample: true },
    { id: uid(), date: d(1), name: "Lucian's Luscious Lasagna", platform: 'exercism', difficulty: 'Easy', url: 'https://exercism.org/tracks/javascript/exercises/lucians-luscious-lasagna', status: 'solved', sample: true },
    { id: uid(), date: d(1), name: 'Even or Odd', platform: 'codewars', difficulty: '8 kyu', url: cw('Even or Odd'), status: 'solved', sample: true },
    { id: uid(), date: d(3), name: 'Working with variables', platform: 'jsinfo', difficulty: 'Importance 2', url: JS + 'variables#tasks', status: 'solved', sample: true },
    { id: uid(), date: d(5), name: "Annalyn's Infiltration", platform: 'exercism', difficulty: 'Easy', url: 'https://exercism.org/tracks/javascript/exercises/annalyns-infiltration', status: 'stuck', sample: true },
    { id: uid(), date: d(6), name: 'Multiply', platform: 'codewars', difficulty: '8 kyu', url: cw('Multiply'), status: 'redo', sample: true },
  ]

  /** Review state that matches the sample status: new and learning words are due today. */
  const reviewFor = (status: Word['status'], added: string): ReviewState => {
    if (status === 'new') return { recognize: { box: 0, due: added, correct: 0, wrong: 0 } }
    if (status === 'learning') {
      return {
        recognize: { box: 1, due: t, correct: 1, wrong: 1, lastReviewed: d(1) },
        recall: { box: 0, due: t, correct: 0, wrong: 0 },
      }
    }
    return {
      recognize: { box: 3, due: shiftKey(t, 5), correct: 3, wrong: 0, lastReviewed: d(2) },
      recall: { box: 3, due: shiftKey(t, 4), correct: 3, wrong: 1, lastReviewed: d(3) },
    }
  }

  const w = (
    english: string,
    georgian: string,
    examples: string[],
    tags: string[],
    daysAgo: number,
    status: Word['status'] = 'new',
    note = '',
  ): Word => ({
    id: uid(), english, georgian, examples, tags, note, status, addedAt: d(daysAgo), sample: true,
    review: reviewFor(status, d(daysAgo)),
  })

  const words: Word[] = [
    w('precedence', 'უპირატესობა, პრიორიტეტი', ['Multiplication has higher precedence than addition.', 'Check the precedence table when you are not sure.'], ['programming'], 1, 'new'),
    w('otherwise', 'სხვა შემთხვევაში', ['Use strict mode, otherwise some errors stay silent.'], ['grammar'], 0, 'new'),
    w('explicit', 'აშკარა, ცხადად გამოხატული', ['An explicit conversion is easier to read than an implicit one.'], ['programming'], 2, 'learning', 'Opposite: implicit — არაცხადი'),
    w('nevertheless', 'მიუხედავად ამისა', ['The code was old. Nevertheless, it worked well.'], ['grammar'], 3, 'learning'),
    w('deprecated', 'მოძველებული (აღარ არის რეკომენდებული)', ['The "var" keyword is not deprecated, but we rarely use it now.'], ['programming'], 5, 'new'),
    w('concise', 'მოკლე, ლაკონური', ['Arrow functions give us a concise syntax.', 'Please keep your answer concise.'], ['writing'], 6, 'learned'),
    w('tedious', 'მომაბეზრებელი, დამღლელი', ['Writing the same check again and again is tedious.'], [], 8, 'learned'),
  ]

  return { version: 1, logs, challenges, words, knownWords: [], settings: { ...DEFAULT_SETTINGS } }
}

export function emptyData(): AppData {
  return { version: 1, logs: [], challenges: [], words: [], knownWords: [], settings: { ...DEFAULT_SETTINGS } }
}
