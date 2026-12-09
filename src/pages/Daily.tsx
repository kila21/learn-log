import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PartyPopper, Settings2 } from 'lucide-react'
import { useMarkKnown, useUnmarkKnown } from '../hooks/data/useTodayData'
import { ErrorState, GridSkeleton } from '../components/Skeleton'
import { useTodayWords } from '../features/daily/useTodayWords'
import { DailyWordCard } from '../features/daily/DailyWordCard'
import { WordForm, type WordDraft } from '../features/WordForm'
import { Button, Card, PageHeader } from '../components/ui'

export function Daily() {
  const { mutate: markKnown } = useMarkKnown()
  const { mutate: unmarkKnown } = useUnmarkKnown()
  const { items, done, total, isLoading, error, refetch } = useTodayWords()
  const navigate = useNavigate()
  const [draft, setDraft] = useState<WordDraft | null>(null)
  const allDone = total > 0 && done === total

  return (
    <div>
      <PageHeader
        title="Today's words"
        subtitle={`${total || 'A few'} new words for today (about B1–B2). The same words stay all day.`}
        actions={
          <Button variant="ghost" icon={<Settings2 className="size-4" />} onClick={() => navigate('/settings')}>
            Words per day
          </Button>
        }
      />

      <Card className="mb-6 p-4 sm:p-5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">{allDone ? 'All done for today!' : 'Your progress'}</span>
          <span className="tabular-nums">
            {done} / {total} <span className="text-muted">done</span>
          </span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-400 to-teal-400 transition-all duration-500"
            style={{ width: `${total ? (done / total) * 100 : 0}%` }}
          />
        </div>
        <p className="mt-3 text-xs text-muted">
          For each word: press <b className="text-ink">I know it</b> (it will not come back), or <b className="text-ink">Add to my words</b> and write the
          Georgian meaning.
        </p>
      </Card>

      {allDone && (
        <div className="mb-6 flex animate-pop items-center gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-400/8 px-4 py-3 text-sm">
          <PartyPopper className="size-5 shrink-0 text-emerald-500" />
          <p className="flex-1">
            <span className="font-medium">Great work!</span> <span className="text-muted">Come back tomorrow for new words, or review the words you saved.</span>
          </p>
          <Button size="sm" onClick={() => navigate('/review')}>
            Review
          </Button>
        </div>
      )}

      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : isLoading ? (
        <GridSkeleton className="md:grid-cols-2 xl:grid-cols-2" cards={4} />
      ) : total === 0 ? (
        <Card className="p-8 text-center text-sm text-muted">You have seen every word in the list. Amazing!</Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <DailyWordCard
              key={item.word}
              item={item}
              onKnow={() => markKnown(item.word)}
              onUndoKnow={() => unmarkKnown(item.word)}
              onAdd={setDraft}
            />
          ))}
        </div>
      )}

      <p className="mt-8 text-center text-[11px] leading-relaxed text-muted">
        Word list:{' '}
        <a href="https://www.newgeneralservicelist.com/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
          New General Service List
        </a>{' '}
        by Browne, Culligan &amp; Phillips,{' '}
        <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
          CC BY-SA 4.0
        </a>
        . Definitions:{' '}
        <a href="https://dictionaryapi.dev/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
          Free Dictionary API
        </a>
        .
      </p>

      {draft && <WordForm draft={draft} onClose={() => setDraft(null)} />}
    </div>
  )
}
