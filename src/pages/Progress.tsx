import { useMemo, useState } from 'react'
import { BookOpen, Clock, Code2, ExternalLink, NotebookPen, Pencil, Plus, SearchX, Trash2 } from 'lucide-react'
import {
  CHALLENGE_STATUS_LABEL,
  PLATFORM_LABEL,
  type Challenge,
  type ChallengeStatus,
  type LogEntry,
  type Platform,
} from '../types'
import { useLogEntries, useDeleteLogEntry } from '../hooks/data/useLogs'
import { useChallenges, useDeleteChallenge } from '../hooks/data/useChallenges'
import { ErrorState, ListSkeleton } from '../components/Skeleton'
import { LogForm } from '../features/LogForm'
import { ChallengeForm } from '../features/ChallengeForm'
import { ConfirmDialog } from '../components/Modal'
import { EmptyState } from '../components/EmptyState'
import { Badge, Button, Card, Chips, IconButton, PageHeader, SearchInput, Select, type Tone } from '../components/ui'
import { formatDay } from '../lib/date'

type Show = 'all' | 'reading' | 'challenges'
type PlatformFilter = 'all' | Platform
type StatusFilter = 'all' | ChallengeStatus

const PLATFORM_TONE: Record<Platform, Tone> = { codewars: 'rose', exercism: 'violet', jsinfo: 'amber' }
const STATUS_TONE: Record<ChallengeStatus, Tone> = { solved: 'emerald', stuck: 'rose', redo: 'amber' }

type Pending = { kind: 'log'; item: LogEntry } | { kind: 'challenge'; item: Challenge }

export function Progress() {
  const logsQ = useLogEntries()
  const challengesQ = useChallenges()
  const { mutate: deleteLog } = useDeleteLogEntry()
  const { mutate: deleteChallenge } = useDeleteChallenge()
  const data = useMemo(() => ({ logs: logsQ.data ?? [], challenges: challengesQ.data ?? [] }), [logsQ.data, challengesQ.data])
  const loadError = [logsQ, challengesQ].find((q) => q.isError && q.data === undefined)?.error ?? null
  const isLoading = !loadError && (logsQ.isPending || challengesQ.isPending)
  const [query, setQuery] = useState('')
  const [show, setShow] = useState<Show>('all')
  const [platform, setPlatform] = useState<PlatformFilter>('all')
  const [status, setStatus] = useState<StatusFilter>('all')

  const [logForm, setLogForm] = useState<{ initial?: LogEntry } | null>(null)
  const [challengeForm, setChallengeForm] = useState<{ initial?: Challenge } | null>(null)
  const [toDelete, setToDelete] = useState<Pending | null>(null)

  const challengeFilterOn = platform !== 'all' || status !== 'all'

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    const match = (...fields: Array<string | undefined>) => !q || fields.some((f) => f?.toLowerCase().includes(q))

    const logs =
      show === 'challenges' || challengeFilterOn
        ? []
        : data.logs.filter((l) => match(l.note, ...l.chapters.map((c) => c.title)))
    const challenges =
      show === 'reading'
        ? []
        : data.challenges.filter(
            (c) =>
              (platform === 'all' || c.platform === platform) &&
              (status === 'all' || c.status === status) &&
              match(c.name, c.difficulty, PLATFORM_LABEL[c.platform]),
          )

    const map = new Map<string, { logs: LogEntry[]; challenges: Challenge[] }>()
    const get = (date: string) => {
      let g = map.get(date)
      if (!g) {
        g = { logs: [], challenges: [] }
        map.set(date, g)
      }
      return g
    }
    logs.forEach((l) => get(l.date).logs.push(l))
    challenges.forEach((c) => get(c.date).challenges.push(c))
    return [...map.entries()].sort(([a], [b]) => b.localeCompare(a))
  }, [data, query, show, platform, status, challengeFilterOn])

  const isEmpty = data.logs.length === 0 && data.challenges.length === 0
  const filtersActive = query !== '' || show !== 'all' || challengeFilterOn

  return (
    <div>
      <PageHeader
        title="Progress"
        subtitle="Your reading and coding practice, day by day."
        actions={
          <>
            <Button icon={<Code2 className="size-4" />} onClick={() => setChallengeForm({})}>
              Challenge
            </Button>
            <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setLogForm({})}>
              Study log
            </Button>
          </>
        }
      />

      {loadError ? (
        <ErrorState
          error={loadError}
          onRetry={() => {
            void logsQ.refetch()
            void challengesQ.refetch()
          }}
        />
      ) : isLoading ? (
        <ListSkeleton />
      ) : isEmpty ? (
        <EmptyState
          icon={NotebookPen}
          title="No progress yet"
          text="Add your first study log after reading javascript.info, or save a challenge you solved."
          action={
            <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setLogForm({})}>
              Add first log
            </Button>
          }
        />
      ) : (
        <>
          <div className="mb-6 space-y-3">
            <SearchInput value={query} onChange={setQuery} placeholder="Search chapters, notes, challenges…" />
            <div className="flex flex-wrap items-center gap-2">
              <Chips<Show>
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'reading', label: 'Reading' },
                  { value: 'challenges', label: 'Challenges' },
                ]}
                value={show}
                onChange={setShow}
              />
              {show !== 'reading' && (
                <div className="flex gap-2">
                  <Select value={platform} onChange={(e) => setPlatform(e.target.value as PlatformFilter)} className="h-8 w-auto rounded-full pr-8 text-xs" aria-label="Filter by platform">
                    <option value="all">Any platform</option>
                    {(Object.keys(PLATFORM_LABEL) as Platform[]).map((p) => (
                      <option key={p} value={p}>
                        {PLATFORM_LABEL[p]}
                      </option>
                    ))}
                  </Select>
                  <Select value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} className="h-8 w-auto rounded-full pr-8 text-xs" aria-label="Filter by status">
                    <option value="all">Any status</option>
                    {(Object.keys(CHALLENGE_STATUS_LABEL) as ChallengeStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {CHALLENGE_STATUS_LABEL[s]}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
              {filtersActive && (
                <button
                  type="button"
                  className="text-xs text-muted underline-offset-2 hover:text-ink hover:underline"
                  onClick={() => {
                    setQuery('')
                    setShow('all')
                    setPlatform('all')
                    setStatus('all')
                  }}
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>

          {groups.length === 0 ? (
            <EmptyState icon={SearchX} title="Nothing found" text="Try another search word or change the filters." />
          ) : (
            <div className="space-y-8">
              {groups.map(([date, g]) => {
                const minutes = g.logs.reduce((s, l) => s + l.minutes, 0)
                return (
                  <section key={date} className="animate-fade-up">
                    <div className="sticky top-[57px] z-10 -mx-1 mb-3 flex items-baseline justify-between bg-bg/85 px-1 py-1.5 backdrop-blur md:top-0">
                      <h2 className="text-sm font-semibold">{formatDay(date)}</h2>
                      <span className="text-xs text-muted">
                        {minutes > 0 && `${minutes} min · `}
                        {date}
                      </span>
                    </div>
                    <div className="space-y-3">
                      {g.logs.map((log) => (
                        <LogCard key={log.id} log={log} onEdit={() => setLogForm({ initial: log })} onDelete={() => setToDelete({ kind: 'log', item: log })} />
                      ))}
                      {g.challenges.map((c) => (
                        <ChallengeCard key={c.id} challenge={c} onEdit={() => setChallengeForm({ initial: c })} onDelete={() => setToDelete({ kind: 'challenge', item: c })} />
                      ))}
                    </div>
                  </section>
                )
              })}
            </div>
          )}
        </>
      )}

      {logForm && <LogForm initial={logForm.initial} onClose={() => setLogForm(null)} />}
      {challengeForm && <ChallengeForm initial={challengeForm.initial} onClose={() => setChallengeForm(null)} />}
      <ConfirmDialog
        open={toDelete !== null}
        title={toDelete?.kind === 'log' ? 'Delete this study log?' : 'Delete this challenge?'}
        message="This cannot be undone."
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (!toDelete) return
          if (toDelete.kind === 'log') deleteLog(toDelete.item.id)
          else deleteChallenge(toDelete.item.id)
        }}
      />
    </div>
  )
}

function Actions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="-mr-1.5 -mt-1.5 flex shrink-0 opacity-100 transition md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100">
      <IconButton label="Edit" onClick={onEdit}>
        <Pencil className="size-4" />
      </IconButton>
      <IconButton label="Delete" onClick={onDelete} className="hover:text-rose-500">
        <Trash2 className="size-4" />
      </IconButton>
    </div>
  )
}

function LogCard({ log, onEdit, onDelete }: { log: LogEntry; onEdit: () => void; onDelete: () => void }) {
  return (
    <Card className="group p-4 sm:p-5">
      <div className="flex gap-3.5">
        <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-teal-500/12 text-teal-600 dark:text-teal-300">
          <BookOpen className="size-[18px]" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 pt-1.5 text-xs text-muted">
              <span className="font-medium text-ink">Reading</span>
              {log.minutes > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3.5" /> {log.minutes} min
                </span>
              )}
            </div>
            <Actions onEdit={onEdit} onDelete={onDelete} />
          </div>
          {log.chapters.length > 0 && (
            <ul className="mt-1.5 space-y-1">
              {log.chapters.map((c) => (
                <li key={c.id} className="text-[15px]">
                  {c.url ? (
                    <a href={c.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium decoration-teal-400/50 underline-offset-4 hover:underline">
                      {c.title}
                      <ExternalLink className="size-3.5 text-muted" />
                    </a>
                  ) : (
                    <span className="font-medium">{c.title}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
          {log.note && <p className="mt-2 rounded-lg bg-surface-2/60 px-3 py-2 text-sm text-muted whitespace-pre-wrap">{log.note}</p>}
        </div>
      </div>
    </Card>
  )
}

function ChallengeCard({ challenge: c, onEdit, onDelete }: { challenge: Challenge; onEdit: () => void; onDelete: () => void }) {
  return (
    <Card className="group p-4 sm:p-5">
      <div className="flex gap-3.5">
        <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-300">
          <Code2 className="size-[18px]" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 pt-1">
              {c.url ? (
                <a href={c.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[15px] font-medium decoration-sky-400/50 underline-offset-4 hover:underline">
                  <span className="truncate">{c.name}</span>
                  <ExternalLink className="size-3.5 shrink-0 text-muted" />
                </a>
              ) : (
                <span className="text-[15px] font-medium">{c.name}</span>
              )}
            </div>
            <Actions onEdit={onEdit} onDelete={onDelete} />
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Badge tone={PLATFORM_TONE[c.platform]}>{PLATFORM_LABEL[c.platform]}</Badge>
            {c.difficulty && <Badge>{c.difficulty}</Badge>}
            <Badge tone={STATUS_TONE[c.status]}>{CHALLENGE_STATUS_LABEL[c.status]}</Badge>
          </div>
        </div>
      </div>
    </Card>
  )
}
