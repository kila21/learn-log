import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Brain, Languages, Plus, Quote, SearchX } from 'lucide-react'
import { WORD_STATUS_LABEL, type Word, type WordStatus } from '../types'
import { useDeleteWord, useWords } from '../hooks/data/useWords'
import { ErrorState, GridSkeleton } from '../components/Skeleton'
import { WordForm } from '../features/WordForm'
import { WordDetail } from '../features/WordDetail'
import { STATUS_TONE } from '../features/wordUtils'
import { ConfirmDialog } from '../components/Modal'
import { EmptyState } from '../components/EmptyState'
import { Badge, Button, Card, Chips, PageHeader, SearchInput, Select } from '../components/ui'
import { formatShort } from '../lib/date'
import { SpeakButton } from '../components/SpeakButton'

type StatusFilter = 'all' | WordStatus
type Sort = 'newest' | 'oldest' | 'az' | 'za'

const SORTERS: Record<Sort, (a: Word, b: Word) => number> = {
  newest: (a, b) => b.addedAt.localeCompare(a.addedAt),
  oldest: (a, b) => a.addedAt.localeCompare(b.addedAt),
  az: (a, b) => a.english.localeCompare(b.english, 'en', { sensitivity: 'base' }),
  za: (a, b) => b.english.localeCompare(a.english, 'en', { sensitivity: 'base' }),
}

const NO_WORDS: Word[] = []

export function Words() {
  const wordsQ = useWords()
  const { mutate: deleteWord } = useDeleteWord()
  const data = { words: wordsQ.data ?? NO_WORDS }
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [tag, setTag] = useState('all')
  const [sort, setSort] = useState<Sort>('newest')

  const [detailId, setDetailId] = useState<string | null>(null)
  const [form, setForm] = useState<{ initial?: Word } | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const allTags = useMemo(() => [...new Set(data.words.flatMap((w) => w.tags))].sort(), [data.words])

  const counts = useMemo(() => {
    const c: Record<StatusFilter, number> = { all: data.words.length, new: 0, learning: 0, learned: 0 }
    data.words.forEach((w) => c[w.status]++)
    return c
  }, [data.words])

  const words = useMemo(() => {
    const q = query.trim().toLowerCase()
    return data.words
      .filter(
        (w) =>
          (status === 'all' || w.status === status) &&
          (tag === 'all' || w.tags.includes(tag)) &&
          (!q ||
            w.english.toLowerCase().includes(q) ||
            w.georgian.toLowerCase().includes(q) ||
            w.examples.some((e) => e.toLowerCase().includes(q)) ||
            w.tags.some((t) => t.includes(q))),
      )
      .sort(SORTERS[sort])
  }, [data.words, query, status, tag, sort])

  const detailWord = data.words.find((w) => w.id === detailId)
  const deleteWordItem = data.words.find((w) => w.id === deleteId)

  return (
    <div>
      <PageHeader
        title="English words"
        subtitle="New words from your reading, with Georgian meanings."
        actions={
          <>
            {data.words.length > 0 && (
              <Button icon={<Brain className="size-4" />} onClick={() => navigate('/review')}>
                Review
              </Button>
            )}
            <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setForm({})}>
              Add word
            </Button>
          </>
        }
      />

      {wordsQ.isError && !wordsQ.data ? (
        <ErrorState error={wordsQ.error} onRetry={() => void wordsQ.refetch()} />
      ) : wordsQ.isPending ? (
        <GridSkeleton className="mt-4" />
      ) : data.words.length === 0 ? (
        <EmptyState
          icon={Languages}
          title="No words yet — add your first word"
          text="When you find a new English word while reading, save it here with the Georgian meaning and an example."
          action={
            <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setForm({})}>
              Add first word
            </Button>
          }
        />
      ) : (
        <>
          <div className="mb-6 space-y-3">
            <SearchInput value={query} onChange={setQuery} placeholder="Search English, Georgian, examples…" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Chips<StatusFilter>
                options={(['all', 'new', 'learning', 'learned'] as const).map((s) => ({
                  value: s,
                  label: `${s === 'all' ? 'All' : WORD_STATUS_LABEL[s]} ${counts[s]}`,
                }))}
                value={status}
                onChange={setStatus}
              />
              <div className="flex gap-2">
                {allTags.length > 0 && (
                  <Select value={tag} onChange={(e) => setTag(e.target.value)} className="h-8 w-auto rounded-full pr-8 text-xs" aria-label="Filter by tag">
                    <option value="all">All tags</option>
                    {allTags.map((t) => (
                      <option key={t} value={t}>
                        #{t}
                      </option>
                    ))}
                  </Select>
                )}
                <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-8 w-auto rounded-full pr-8 text-xs" aria-label="Sort words">
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="az">A–Z</option>
                  <option value="za">Z–A</option>
                </Select>
              </div>
            </div>
          </div>

          {words.length === 0 ? (
            <EmptyState icon={SearchX} title="No words found" text="Try another search word or change the filters." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {words.map((w) => (
                <div
                  key={w.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Open ${w.english}`}
                  onClick={() => setDetailId(w.id)}
                  onKeyDown={(e) => {
                    if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault()
                      setDetailId(w.id)
                    }
                  }}
                  className="animate-fade-up rounded-2xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400"
                >
                  <Card className="flex h-full flex-col p-4 transition duration-200 hover:-translate-y-0.5 hover:border-teal-400/40 hover:shadow-lg">
                    <div className="flex items-start gap-1.5">
                      <h3 className="min-w-0 text-lg font-semibold tracking-tight break-words">{w.english}</h3>
                      <SpeakButton text={w.english} size="sm" className="-ml-0.5" />
                      <Badge tone={STATUS_TONE[w.status]} className="mt-1 ml-auto shrink-0">
                        {WORD_STATUS_LABEL[w.status]}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-sm text-teal-700 dark:text-teal-300" lang="ka">
                      {w.georgian}
                    </p>
                    {w.examples[0] && (
                      <p className="mt-3 line-clamp-2 flex gap-1.5 text-[13px] leading-relaxed text-muted">
                        <Quote className="mt-0.5 size-3 shrink-0 opacity-60" />
                        {w.examples[0]}
                      </p>
                    )}
                    <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3 text-[11px] text-muted">
                      {w.tags.slice(0, 3).map((t) => (
                        <span key={t}>#{t}</span>
                      ))}
                      <span className="ml-auto">
                        {formatShort(w.addedAt)}
                      </span>
                    </div>
                  </Card>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {detailWord && (
        <WordDetail
          word={detailWord}
          onClose={() => setDetailId(null)}
          onEdit={() => {
            setDetailId(null)
            setForm({ initial: detailWord })
          }}
          onDelete={() => setDeleteId(detailWord.id)}
        />
      )}
      {form && (
        <WordForm
          initial={form.initial}
          onClose={() => setForm(null)}
          onSaved={(w) => {
            if (form.initial) setDetailId(w.id)
          }}
        />
      )}
      <ConfirmDialog
        open={deleteWordItem !== undefined}
        title="Delete this word?"
        message={deleteWordItem ? `“${deleteWordItem.english}” will be removed. This cannot be undone.` : ''}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (!deleteId) return
          deleteWord(deleteId)
          setDetailId(null)
        }}
      />
    </div>
  )
}
