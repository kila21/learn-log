import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Brain, CheckCircle2, Code2, GraduationCap, Flame, Languages, Sparkles, Trophy, X, type LucideIcon } from 'lucide-react'
import { useData } from '../store/DataContext'
import { useQuickAdd } from '../features/QuickAdd'
import { activityByDay, computeStreaks, computeTotals } from '../lib/stats'
import { formatDay, todayKey } from '../lib/date'
import { dueWordCount, nextReviewDate } from '../lib/srs'
import { Heatmap } from '../components/Heatmap'
import { TodayWordsCard } from '../features/daily/TodayWordsCard'
import { Button, Card, cx } from '../components/ui'

function greeting(): string {
  const h = new Date().getHours()
  if (h < 5) return 'Good night'
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

function Stat({ icon: Icon, label, value, sub, tone }: { icon: LucideIcon; label: string; value: number | string; sub?: string; tone: string }) {
  return (
    <Card className="p-4 sm:p-5">
      <div className={cx('mb-3 grid size-9 place-items-center rounded-xl', tone)}>
        <Icon className="size-[18px]" />
      </div>
      <div className="text-2xl font-semibold tracking-tight tabular-nums">{value}</div>
      <div className="mt-0.5 text-xs text-muted">
        {label}
        {sub && <span className="opacity-70"> · {sub}</span>}
      </div>
    </Card>
  )
}

export function Dashboard() {
  const { data, hasSamples, clearSamples } = useData()
  const quickAdd = useQuickAdd()

  const activity = useMemo(() => activityByDay(data), [data])
  const streaks = useMemo(() => computeStreaks(new Set(activity.keys())), [activity])
  const totals = useMemo(() => computeTotals(data), [data])

  const today = todayKey()
  const todayChapters = data.logs.filter((l) => l.date === today).flatMap((l) => l.chapters)
  const todayMinutes = data.logs.filter((l) => l.date === today).reduce((s, l) => s + l.minutes, 0)
  const todayChallenges = data.challenges.filter((c) => c.date === today)
  const todayWords = data.words.filter((w) => w.addedAt === today)
  const studiedToday = activity.has(today)
  const dueWords = dueWordCount(data.words, today)
  const nextReview = nextReviewDate(data.words, today)
  const reviewText = dueWords
    ? `${dueWords} ${dueWords === 1 ? 'word' : 'words'} due today`
    : data.words.length
      ? `All caught up${nextReview ? ` · next review ${formatDay(nextReview).toLowerCase()}` : ''}`
      : 'Add words to start reviewing'

  const steps = [
    { label: 'Read javascript.info', done: todayChapters.length > 0, detail: todayChapters.length ? `${todayChapters.length} chapter${todayChapters.length > 1 ? 's' : ''} · ${todayMinutes} min` : 'Goal: 30–40 min' },
    { label: 'Solve a challenge', done: todayChallenges.length > 0, detail: todayChallenges.length ? `${todayChallenges.length} done` : 'Goal: 1–2' },
    { label: 'Save new words', done: todayWords.length > 0, detail: todayWords.length ? `${todayWords.length} saved` : 'From your reading' },
  ]
  const doneCount = steps.filter((s) => s.done).length

  return (
    <div className="space-y-6">
      {hasSamples && (
        <div className="flex animate-fade-up items-center gap-3 rounded-2xl border border-sky-400/25 bg-sky-400/8 px-4 py-3 text-sm">
          <Sparkles className="size-4 shrink-0 text-sky-500" />
          <p className="flex-1 text-muted">
            <span className="font-medium text-ink">You are seeing example data.</span> Look around, then clear it to start fresh.
          </p>
          <Button size="sm" onClick={clearSamples} icon={<X className="size-3.5" />}>
            Clear examples
          </Button>
        </div>
      )}

      <header>
        <p className="text-sm text-muted">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
          {greeting()} 👋
        </h1>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        {/* Today */}
        <Card className="relative overflow-hidden p-5 sm:p-6">
          <div className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-teal-400/10 blur-3xl" />
          <div className="relative flex items-center justify-between">
            <h2 className="font-semibold">Today</h2>
            <span className="text-xs text-muted tabular-nums">{doneCount}/3 done</span>
          </div>
          <div className="relative mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-400 transition-all duration-500" style={{ width: `${(doneCount / 3) * 100}%` }} />
          </div>
          <ul className="relative mt-4 space-y-2.5">
            {steps.map((s) => (
              <li key={s.label} className="flex items-center gap-3 text-sm">
                <CheckCircle2 className={cx('size-5 shrink-0 transition', s.done ? 'text-emerald-500' : 'text-line')} strokeWidth={s.done ? 2.25 : 1.75} />
                <span className={cx('flex-1', s.done && 'text-muted line-through decoration-muted/40')}>{s.label}</span>
                <span className="text-xs text-muted">{s.detail}</span>
              </li>
            ))}
          </ul>
          <div className="relative mt-5 grid grid-cols-3 gap-2">
            {[
              { kind: 'chapter' as const, label: 'Chapter', icon: BookOpen },
              { kind: 'challenge' as const, label: 'Challenge', icon: Code2 },
              { kind: 'word' as const, label: 'Word', icon: Languages },
            ].map(({ kind, label, icon: Icon }) => (
              <button
                key={kind}
                type="button"
                onClick={() => quickAdd(kind)}
                className="group flex flex-col items-center gap-1.5 rounded-2xl border border-line bg-surface-2/60 px-2 py-3.5 text-xs font-medium transition hover:-translate-y-0.5 hover:border-teal-400/40 hover:bg-teal-400/8 active:translate-y-0"
              >
                <span className="grid size-9 place-items-center rounded-xl bg-teal-400/12 text-teal-600 transition group-hover:scale-110 dark:text-teal-300">
                  <Icon className="size-[18px]" />
                </span>
                + {label}
              </button>
            ))}
          </div>
        </Card>

        {/* Streak */}
        <div className="grid grid-cols-2 gap-4">
          <Card className="col-span-2 flex items-center gap-4 p-5 sm:p-6">
            <div className={cx('grid size-14 shrink-0 place-items-center rounded-2xl', streaks.current > 0 ? 'bg-gradient-to-br from-amber-300 to-orange-500 text-orange-950 shadow-[0_8px_24px_-8px_rgb(249_115_22/0.6)]' : 'bg-surface-2 text-muted')}>
              <Flame className="size-7" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-3xl font-semibold tracking-tight tabular-nums">
                {streaks.current} <span className="text-base font-normal text-muted">{streaks.current === 1 ? 'day' : 'days'}</span>
              </div>
              <div className="text-xs text-muted">
                {streaks.current === 0
                  ? 'Study today to start a streak'
                  : studiedToday
                    ? 'Current streak — great work today!'
                    : 'Current streak — study today to keep it'}
              </div>
            </div>
            <div className="text-right">
              <div className="flex items-center justify-end gap-1 text-lg font-semibold tabular-nums">
                <Trophy className="size-4 text-amber-500" />
                {streaks.best}
              </div>
              <div className="text-[11px] text-muted">Best streak</div>
            </div>
          </Card>
          <Link to="/review" className="col-span-2 block">
            <Card className="group flex items-center gap-4 p-5 transition hover:border-violet-400/40">
              <div className="grid size-10 place-items-center rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-300">
                <Brain className="size-5" />
              </div>
              <div className="flex-1">
                <div className="text-sm font-medium">Review your words</div>
                <div className={cx('text-xs', dueWords ? 'font-medium text-violet-600 dark:text-violet-300' : 'text-muted')}>{reviewText}</div>
              </div>
              <ArrowRight className="size-4 text-muted transition group-hover:translate-x-1 group-hover:text-ink" />
            </Card>
          </Link>
        </div>
      </div>

      <TodayWordsCard />

      {/* Totals */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={BookOpen} label="Chapters read" value={totals.chapters} sub={`${Math.round(totals.minutes / 60)}h total`} tone="bg-teal-500/12 text-teal-600 dark:text-teal-300" />
        <Stat icon={Code2} label="Challenges solved" value={totals.solved} sub={`${totals.challenges} total`} tone="bg-sky-500/12 text-sky-600 dark:text-sky-300" />
        <Stat icon={Languages} label="Words saved" value={totals.words} tone="bg-amber-500/12 text-amber-600 dark:text-amber-300" />
        <Stat icon={GraduationCap} label="Words learned" value={totals.learned} sub={totals.words ? `${Math.round((totals.learned / totals.words) * 100)}%` : undefined} tone="bg-emerald-500/12 text-emerald-600 dark:text-emerald-300" />
      </div>

      {/* Heatmap */}
      <Card className="p-5 sm:p-6">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-semibold">Study days</h2>
          <span className="text-xs text-muted">{activity.size} days in total</span>
        </div>
        <Heatmap activity={activity} />
      </Card>
    </div>
  )
}
