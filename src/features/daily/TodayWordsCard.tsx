import { Link } from 'react-router-dom'
import { ArrowRight, Check, Sparkles } from 'lucide-react'
import { Card, cx } from '../../components/ui'
import { useTodayWords } from './useTodayWords'

/** Dashboard summary of today's new words. */
export function TodayWordsCard() {
  const { items, done, total } = useTodayWords()
  if (total === 0) return null
  const allDone = done === total

  return (
    <Link to="/daily" className="group block">
      <Card className="relative overflow-hidden p-5 transition hover:border-teal-400/40 sm:p-6">
        <div className="pointer-events-none absolute -bottom-24 -left-16 size-56 rounded-full bg-violet-400/10 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-300">
            <Sparkles className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">Today's words</h2>
            <p className="text-xs text-muted">{allDone ? 'All done for today — great job!' : 'New B1–B2 words to learn today'}</p>
          </div>
          <span className="text-sm font-medium tabular-nums">
            {done} / {total} <span className="text-xs font-normal text-muted">done</span>
          </span>
          <ArrowRight className="size-4 text-muted transition group-hover:translate-x-1 group-hover:text-ink" />
        </div>
        <div className="relative mt-4 h-1.5 overflow-hidden rounded-full bg-surface-2">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-400 to-teal-400 transition-all duration-500"
            style={{ width: `${(done / total) * 100}%` }}
          />
        </div>
        <div className="relative mt-4 flex flex-wrap gap-1.5">
          {items.map((i) => (
            <span
              key={i.word}
              className={cx(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ring-1 transition',
                i.state === 'todo' ? 'bg-surface-2 text-ink ring-line' : 'bg-teal-500/10 text-teal-700 ring-teal-500/20 dark:text-teal-300',
              )}
            >
              {i.state !== 'todo' && <Check className="size-3" />}
              {i.word}
            </span>
          ))}
        </div>
      </Card>
    </Link>
  )
}
