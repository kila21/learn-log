import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Brain, CalendarCheck, Check, Dumbbell, ExternalLink, PartyPopper, Play, Quote, RotateCcw, Undo2, X } from 'lucide-react'
import type { Direction, Word } from '../types'
import { useSaveWord, useWords } from '../hooks/data/useWords'
import { useSettings } from '../hooks/data/useSettings'
import { ErrorState, Skeleton } from '../components/Skeleton'
import { answerCard, buildPractice, cardKey, dueCards, nextReviewDate, spreadPairs, type CardRef } from '../lib/srs'
import { formatDay, todayKey } from '../lib/date'
import { pronounce } from '../lib/speech'
import { Highlight, cambridgeUrl, maskWord } from '../features/wordUtils'
import { EmptyState } from '../components/EmptyState'
import { SpeakButton } from '../components/SpeakButton'
import { Badge, Button, Card, Chips, PageHeader, cx } from '../components/ui'

type Scope = 'new' | 'all'
type DirOpt = Direction | 'both'
type SizeOpt = '10' | '20' | 'all'

const DIR_LABEL: Record<Direction, string> = { recognize: 'EN → KA', recall: 'KA → EN' }

interface Session {
  /** Cards to show. A missed card is added once more at the end. */
  queue: CardRef[]
  pos: number
  flipped: boolean
  /** Result per card: 'knew' only if it was right on the first try. */
  results: Record<string, 'knew' | 'missed'>
  /** Number of different cards in this session. */
  total: number
}

function newSession(cards: CardRef[]): Session {
  const queue = spreadPairs(cards)
  return { queue, pos: 0, flipped: false, results: {}, total: queue.length }
}

const NO_WORDS: Word[] = []

export function Review() {
  const wordsQ = useWords()
  const settings = useSettings()
  const { mutate: updateWordSilently } = useSaveWord()
  const data = { words: wordsQ.data ?? NO_WORDS, settings }
  const navigate = useNavigate()
  const [scope, setScope] = useState<Scope>('all')
  const [dirOpt, setDirOpt] = useState<DirOpt>('both')
  const [size, setSize] = useState<SizeOpt>('20')
  const [session, setSession] = useState<Session | null>(null)

  const today = todayKey()
  const due = useMemo(() => dueCards(data.words, today), [data.words, today])
  const dueWords = useMemo(() => new Set(due.map((c) => c.wordId)).size, [due])
  const next = useMemo(() => nextReviewDate(data.words, today), [data.words, today])

  const practicePool = useMemo(() => (scope === 'new' ? data.words.filter((w) => w.status === 'new') : data.words), [data.words, scope])
  const recallUnlocked = useMemo(() => practicePool.filter((w) => w.review.recall).length, [practicePool])

  const startPractice = () => {
    const count = size === 'all' ? Number.MAX_SAFE_INTEGER : Number(size)
    setSession(newSession(buildPractice(practicePool, dirOpt, count)))
  }

  const ref = session ? session.queue[session.pos] : undefined
  const current: Word | undefined = ref ? data.words.find((w) => w.id === ref.wordId) : undefined
  const finished = session !== null && (session.pos >= session.queue.length || !current)
  const isRepeat = session !== null && session.pos >= session.total

  const flip = useCallback(() => setSession((s) => (s ? { ...s, flipped: !s.flipped } : s)), [])

  const answer = useCallback(
    (knew: boolean) => {
      if (!session || !current || !ref || !session.flipped) return
      updateWordSilently(answerCard(current, ref.dir, knew))
      const key = cardKey(ref)
      setSession((s) => {
        if (!s) return s
        const firstTime = !(key in s.results)
        return {
          ...s,
          // A missed card comes back one more time, at the end of the session.
          queue: !knew && firstTime ? [...s.queue, ref] : s.queue,
          pos: s.pos + 1,
          flipped: false,
          // The first answer decides the result; a later right answer does not hide a miss.
          results: firstTime ? { ...s.results, [key]: knew ? 'knew' : 'missed' } : s.results,
        }
      })
    },
    [session, current, ref, updateWordSilently],
  )

  // The English side is visible on the front of recognize cards and the back of recall cards.
  const englishVisible = ref !== undefined && session !== null && (ref.dir === 'recognize' ? !session.flipped : session.flipped)

  // Auto-play: runs when the card or the visible side changes (not on every data update).
  const englishWord = current?.english
  const cardPos = session?.pos
  useEffect(() => {
    if (data.settings.autoSpeak && englishVisible && englishWord && cardPos !== undefined) pronounce(englishWord)
  }, [data.settings.autoSpeak, englishVisible, englishWord, cardPos])

  useEffect(() => {
    if (!session || finished) return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        flip()
      } else if (e.key === '1' || e.key === 'ArrowLeft') answer(false)
      else if (e.key === '2' || e.key === 'ArrowRight') answer(true)
      else if ((e.key === 'p' || e.key === 'P') && current && englishVisible) pronounce(current.english)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [session, finished, flip, answer, current, englishVisible])

  /* ---------- Loading / error ---------- */
  if (wordsQ.isError && !wordsQ.data) {
    return (
      <div>
        <PageHeader title="Review" subtitle="Practice your words with flashcards." />
        <ErrorState error={wordsQ.error} onRetry={() => void wordsQ.refetch()} />
      </div>
    )
  }
  if (wordsQ.isPending) {
    return (
      <div>
        <PageHeader title="Review" subtitle="Practice your words with flashcards." />
        <div className="space-y-4" role="status" aria-label="Loading">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
        </div>
      </div>
    )
  }

  /* ---------- No words ---------- */
  if (data.words.length === 0) {
    return (
      <div>
        <PageHeader title="Review" subtitle="Practice your words with flashcards." />
        <EmptyState
          icon={Brain}
          title="No words to review"
          text="Save some English words first. Then come back here to practice them."
          action={
            <Button variant="primary" onClick={() => navigate('/words')}>
              Go to words
            </Button>
          }
        />
      </div>
    )
  }

  /* ---------- Start screen ---------- */
  if (!session) {
    const dueRecognize = due.filter((c) => c.dir === 'recognize').length
    const dueRecall = due.length - dueRecognize
    const practiceDisabled = practicePool.length === 0 || (dirOpt === 'recall' && recallUnlocked === 0)
    return (
      <div>
        <PageHeader title="Review" subtitle="Spaced repetition: each card comes back just before you would forget it." />
        <div className="mx-auto max-w-xl space-y-4">
          {/* Due today */}
          <Card className="relative overflow-hidden p-6 sm:p-8">
            <div className="pointer-events-none absolute -top-20 -right-20 size-56 rounded-full bg-violet-400/10 blur-3xl" />
            {due.length > 0 ? (
              <div className="relative text-center">
                <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-violet-500/12 text-violet-600 dark:text-violet-300">
                  <Brain className="size-7" />
                </div>
                <div className="text-4xl font-semibold tracking-tight tabular-nums">{dueWords}</div>
                <div className="mt-1 text-sm text-muted">{dueWords === 1 ? 'word' : 'words'} due today</div>
                <div className="mt-3 flex justify-center gap-1.5">
                  {dueRecognize > 0 && <Badge tone="sky">{dueRecognize} EN → KA</Badge>}
                  {dueRecall > 0 && <Badge tone="violet">{dueRecall} KA → EN</Badge>}
                </div>
                <Button variant="primary" size="lg" className="mt-6 w-full" icon={<Play className="size-4" />} onClick={() => setSession(newSession(due))}>
                  Start review ({due.length} {due.length === 1 ? 'card' : 'cards'})
                </Button>
              </div>
            ) : (
              <div className="relative text-center">
                <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-300">
                  <CalendarCheck className="size-7" />
                </div>
                <h2 className="text-lg font-semibold">All caught up for today</h2>
                <p className="mt-1 text-sm text-muted">
                  {next ? `Next review: ${formatDay(next)}.` : 'Add words to get reviews.'} You can still practice below.
                </p>
              </div>
            )}
          </Card>

          {/* Practice more */}
          <Card className="p-6">
            <div className="mb-4 flex items-center gap-2">
              <Dumbbell className="size-4 text-muted" />
              <h2 className="font-semibold">Practice more</h2>
            </div>
            <div className="space-y-4">
              <div>
                <div className="mb-2 text-xs font-medium text-muted">Which words?</div>
                <Chips<Scope>
                  options={[
                    { value: 'all', label: `All words (${data.words.length})` },
                    { value: 'new', label: `New only (${data.words.filter((w) => w.status === 'new').length})` },
                  ]}
                  value={scope}
                  onChange={setScope}
                />
              </div>
              <div>
                <div className="mb-2 text-xs font-medium text-muted">Direction</div>
                <Chips<DirOpt>
                  options={[
                    { value: 'both', label: 'Both' },
                    { value: 'recognize', label: 'EN → KA' },
                    { value: 'recall', label: 'KA → EN' },
                  ]}
                  value={dirOpt}
                  onChange={setDirOpt}
                />
                {dirOpt !== 'recognize' && recallUnlocked === 0 && (
                  <p className="mt-2 text-xs text-muted">KA → EN cards unlock after you get a word right in EN → KA.</p>
                )}
              </div>
              <div>
                <div className="mb-2 text-xs font-medium text-muted">How many cards?</div>
                <Chips<SizeOpt>
                  options={[
                    { value: '10', label: '10' },
                    { value: '20', label: '20' },
                    { value: 'all', label: 'All' },
                  ]}
                  value={size}
                  onChange={setSize}
                />
              </div>
              <Button className="w-full" icon={<Dumbbell className="size-4" />} disabled={practiceDisabled} onClick={startPractice}>
                {practicePool.length === 0 ? 'No words in this group' : 'Start practice'}
              </Button>
              <p className="text-xs text-muted">Practice does not push cards further into the future, but a miss brings a card back tomorrow.</p>
            </div>
          </Card>
        </div>
      </div>
    )
  }

  /* ---------- Finished ---------- */
  if (finished || !current || !ref) {
    const missed = Object.entries(session.results)
      .filter(([, r]) => r === 'missed')
      .map(([key]) => {
        const [wordId, dir] = key.split(':') as [string, Direction]
        const word = data.words.find((w) => w.id === wordId)
        return word ? { word, dir, key } : null
      })
      .filter((m): m is { word: Word; dir: Direction; key: string } => m !== null)
    const knewCount = Object.values(session.results).filter((r) => r === 'knew').length
    const stillDue = due.length
    return (
      <div>
        <PageHeader title="Review" />
        <Card className="mx-auto max-w-xl animate-pop p-6 text-center sm:p-8">
          <div className="mx-auto mb-4 grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-teal-300 to-emerald-500 text-emerald-950">
            <PartyPopper className="size-8" />
          </div>
          <h2 className="text-xl font-semibold">Session complete!</h2>
          <p className="mt-1 text-sm text-muted">
            You knew {knewCount} of {session.total} {session.total === 1 ? 'card' : 'cards'} on the first try.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-emerald-500/10 p-4 ring-1 ring-emerald-500/20">
              <div className="text-2xl font-semibold text-emerald-600 tabular-nums dark:text-emerald-300">{knewCount}</div>
              <div className="text-xs text-muted">Knew it</div>
            </div>
            <div className="rounded-2xl bg-rose-500/10 p-4 ring-1 ring-rose-500/20">
              <div className="text-2xl font-semibold text-rose-600 tabular-nums dark:text-rose-300">{missed.length}</div>
              <div className="text-xs text-muted">To practice</div>
            </div>
          </div>
          {missed.length > 0 && (
            <div className="mt-6 text-left">
              <div className="mb-2 text-xs font-medium text-muted">These come back tomorrow:</div>
              <ul className="divide-y divide-line rounded-xl ring-1 ring-line">
                {missed.map(({ word, dir, key }) => (
                  <li key={key} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                    <span className="font-medium">{word.english}</span>
                    <Badge tone={dir === 'recognize' ? 'sky' : 'violet'}>{DIR_LABEL[dir]}</Badge>
                    <span className="ml-auto text-right text-muted" lang="ka">
                      {word.georgian}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="mt-5 text-sm text-muted">
            {stillDue > 0 ? `${stillDue} more ${stillDue === 1 ? 'card is' : 'cards are'} due today.` : next ? `Next review: ${formatDay(next)}.` : ''}
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            {missed.length > 0 && (
              <Button
                variant="primary"
                className="flex-1"
                icon={<RotateCcw className="size-4" />}
                onClick={() => setSession(newSession(missed.map(({ word, dir }) => ({ wordId: word.id, dir }))))}
              >
                Practice missed cards
              </Button>
            )}
            {stillDue > 0 && (
              <Button variant={missed.length ? 'secondary' : 'primary'} className="flex-1" onClick={() => setSession(newSession(due))}>
                Review due cards
              </Button>
            )}
            <Button className="flex-1" onClick={() => setSession(null)}>
              Done
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  /* ---------- Card ---------- */
  const progress = (Math.min(session.pos, session.queue.length) / session.queue.length) * 100
  const recall = ref.dir === 'recall'
  const hint = recall ? current.examples.map((ex) => maskWord(ex, current.english)).find((m): m is string => m !== null) : undefined

  const examples = current.examples.length > 0 && (
    <ul className="mt-5 space-y-2 text-left">
      {current.examples.map((ex, i) => (
        <li key={i} className="flex gap-2.5 rounded-xl bg-surface-2/70 p-3 text-sm leading-relaxed">
          <Quote className="mt-0.5 size-3.5 shrink-0 text-teal-500/70" />
          <span className="flex-1">
            <Highlight text={ex} word={current.english} />
          </span>
          <SpeakButton text={ex} kind="sentence" size="sm" className="-my-1 -mr-1" />
        </li>
      ))}
    </ul>
  )

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-5 flex items-center gap-3">
        <Button variant="ghost" size="sm" icon={<Undo2 className="size-4" />} onClick={() => setSession(null)}>
          Stop
        </Button>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
          <div className="h-full rounded-full bg-gradient-to-r from-violet-400 to-teal-400 transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
        <span className="text-xs text-muted tabular-nums">{isRepeat ? 'Once more' : `${session.pos + 1}/${session.total}`}</span>
      </div>

      <div key={session.pos} className="flip-scene animate-pop">
        <div
          role="button"
          tabIndex={0}
          aria-label={session.flipped ? 'Show the question' : 'Show the answer'}
          onClick={flip}
          className={cx('flip-card grid min-h-[22rem] select-none', session.flipped && 'is-flipped')}
        >
          {/* Front */}
          <Card className={cx('flip-face flex flex-col items-center justify-center p-8 text-center [grid-area:1/1]', session.flipped && 'pointer-events-none')}>
            <div className="mb-auto flex w-full flex-wrap items-center gap-1.5 pb-4">
              <Badge tone={recall ? 'violet' : 'sky'}>{DIR_LABEL[ref.dir]}</Badge>
              {isRepeat && <Badge tone="rose">Again</Badge>}
              {current.tags.slice(0, 2).map((t) => (
                <Badge key={t}>#{t}</Badge>
              ))}
            </div>
            {recall ? (
              <>
                <div className="text-xs font-medium tracking-wider text-muted uppercase">How do you say it in English?</div>
                <h2
                  className={cx(
                    'mt-3 font-semibold tracking-tight break-words text-teal-700 dark:text-teal-300',
                    current.georgian.length > 24 ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl',
                  )}
                  lang="ka"
                >
                  {current.georgian}
                </h2>
                {hint && <p className="mt-5 max-w-md rounded-xl bg-surface-2/70 px-4 py-3 text-sm leading-relaxed text-muted">{hint}</p>}
              </>
            ) : (
              <div className="flex items-center gap-3">
                <h2 className="text-4xl font-semibold tracking-tight break-words sm:text-5xl">{current.english}</h2>
                <SpeakButton text={current.english} />
              </div>
            )}
            <p className="mt-auto pt-8 text-sm text-muted">
              Tap to show the answer <span className="hidden sm:inline">· or press Space</span>
            </p>
          </Card>
          {/* Back */}
          <Card className={cx('flip-face flip-back flex flex-col p-6 sm:p-8 [grid-area:1/1]', !session.flipped && 'pointer-events-none')}>
            <div className="text-center">
              {recall ? (
                <>
                  <div className="text-sm text-muted" lang="ka">
                    {current.georgian}
                  </div>
                  <div className="mt-1 flex items-center justify-center gap-3">
                    <span className="text-3xl font-semibold tracking-tight">{current.english}</span>
                    <SpeakButton text={current.english} />
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-center gap-2 text-sm text-muted">
                    {current.english}
                    <SpeakButton text={current.english} size="sm" />
                  </div>
                  <div className="mt-1 text-2xl font-semibold text-teal-700 sm:text-3xl dark:text-teal-300" lang="ka">
                    {current.georgian}
                  </div>
                </>
              )}
            </div>
            {examples}
            {current.note && <p className="mt-3 text-xs whitespace-pre-line text-muted italic">{current.note}</p>}
            <a
              href={cambridgeUrl(current.english)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="mx-auto mt-auto inline-flex items-center gap-1 pt-4 text-xs text-muted hover:text-ink"
            >
              Cambridge Dictionary <ExternalLink className="size-3" />
            </a>
          </Card>
        </div>
      </div>

      <div className={cx('mt-5 grid grid-cols-2 gap-3 transition-opacity duration-300', session.flipped ? 'opacity-100' : 'pointer-events-none opacity-40')}>
        <Button size="lg" variant="danger" icon={<X className="size-5" />} onClick={() => answer(false)} disabled={!session.flipped}>
          I didn't know it
        </Button>
        <Button size="lg" variant="success" icon={<Check className="size-5" />} onClick={() => answer(true)} disabled={!session.flipped}>
          I knew it
        </Button>
      </div>
      <p className="mt-3 text-center text-xs text-muted">Cards you miss come back once at the end.</p>
      <p className="mt-1 hidden text-center text-xs text-muted sm:block">
        Keys: <kbd className="rounded bg-surface-2 px-1.5 py-0.5 ring-1 ring-line">Space</kbd> flip ·{' '}
        <kbd className="rounded bg-surface-2 px-1.5 py-0.5 ring-1 ring-line">1</kbd> didn't know ·{' '}
        <kbd className="rounded bg-surface-2 px-1.5 py-0.5 ring-1 ring-line">2</kbd> knew it ·{' '}
        <kbd className="rounded bg-surface-2 px-1.5 py-0.5 ring-1 ring-line">P</kbd> say it
      </p>
    </div>
  )
}
