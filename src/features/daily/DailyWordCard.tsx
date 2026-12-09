import { Check, ExternalLink, Languages, Plus, Quote, RotateCw, Undo2, WifiOff } from 'lucide-react'
import type { DictEntry } from '../../lib/dictionary'
import { googleTranslateUrl } from '../../lib/daily'
import { Badge, Button, Card, cx } from '../../components/ui'
import { SpeakButton } from '../../components/SpeakButton'
import { Highlight } from '../wordUtils'
import type { WordDraft } from '../WordForm'
import { useDictionary } from './useDictionary'
import type { TodayWord } from './useTodayWords'

interface Props {
  item: TodayWord
  onKnow: () => void
  onUndoKnow: () => void
  onAdd: (draft: WordDraft) => void
}

function toDraft(word: string, entry: DictEntry | undefined): WordDraft {
  if (!entry) return { english: word, tags: ['daily'] }
  const lines = [
    ...(entry.phonetic ? [entry.phonetic] : []),
    ...entry.meanings.slice(0, 2).map((m) => (m.partOfSpeech ? `(${m.partOfSpeech}) ${m.definition}` : m.definition)),
  ]
  return { english: word, examples: entry.examples, note: lines.join('\n'), tags: ['daily'] }
}

export function DailyWordCard({ item, onKnow, onUndoKnow, onAdd }: Props) {
  const { state, retry } = useDictionary(item.word)
  const entry = state.status === 'ok' ? state.entry : undefined
  const done = item.state !== 'todo'

  return (
    <Card className={cx('flex animate-fade-up flex-col p-5 transition', done && 'opacity-70 hover:opacity-100')}>
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className={cx('text-2xl font-semibold tracking-tight break-words', item.state === 'known' && 'line-through decoration-muted/50')}>
            {item.word}
          </h3>
          <div className="mt-0.5 flex min-h-5 items-center gap-2 text-sm text-muted">
            {entry?.phonetic && <span className="font-mono text-[13px]">{entry.phonetic}</span>}
            {item.rank !== undefined && <span className="text-[11px] opacity-70">NGSL #{item.rank}</span>}
          </div>
        </div>
        <SpeakButton text={item.word} audio={entry?.audio} />
      </div>

      {/* Body */}
      <div className="mt-4 flex-1 text-sm">
        {state.status === 'loading' && (
          <div className="space-y-2" aria-label="Loading definition">
            <div className="h-3.5 w-11/12 animate-pulse rounded bg-surface-2" />
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-surface-2" />
            <div className="mt-4 h-10 animate-pulse rounded-xl bg-surface-2" />
          </div>
        )}
        {state.status === 'error' && (
          <div className="flex items-center gap-3 rounded-xl bg-rose-500/8 px-3 py-2.5 text-rose-700 ring-1 ring-rose-500/15 dark:text-rose-300">
            <WifiOff className="size-4 shrink-0" />
            <span className="flex-1 text-xs">{state.offline ? 'You are offline. Connect to load the definition.' : 'Could not load the definition.'}</span>
            <Button size="sm" variant="ghost" icon={<RotateCw className="size-3.5" />} onClick={retry}>
              Retry
            </Button>
          </div>
        )}
        {state.status === 'notfound' && (
          <p className="rounded-xl bg-surface-2/60 px-3 py-2.5 text-xs text-muted ring-1 ring-line">
            The dictionary has no entry for this word. Use “Translate” to see the meaning.
          </p>
        )}
        {entry && (
          <>
            <ul className="space-y-1.5">
              {entry.meanings.slice(0, 2).map((m, i) => (
                <li key={i} className="leading-relaxed">
                  {m.partOfSpeech && <span className="mr-1.5 text-xs font-medium text-teal-700 italic dark:text-teal-300">{m.partOfSpeech}</span>}
                  {m.definition}
                </li>
              ))}
            </ul>
            {entry.examples.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {entry.examples.map((ex, i) => (
                  <li key={i} className="flex gap-2.5 rounded-xl bg-surface-2/60 p-3 leading-relaxed">
                    <Quote className="mt-0.5 size-3.5 shrink-0 text-teal-500/70" />
                    <span>
                      <Highlight text={ex} word={item.word} />
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-muted">No example sentence in the dictionary.</p>
            )}
          </>
        )}
      </div>

      {/* Actions */}
      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        {item.state === 'todo' && (
          <>
            <Button size="sm" icon={<Check className="size-4" />} onClick={onKnow}>
              I know it
            </Button>
            <a
              href={googleTranslateUrl(item.word)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-muted transition hover:bg-surface-2 hover:text-ink"
            >
              <Languages className="size-4" /> Translate <ExternalLink className="size-3 opacity-60" />
            </a>
            <Button size="sm" variant="primary" className="ml-auto" icon={<Plus className="size-4" />} onClick={() => onAdd(toDraft(item.word, entry))}>
              Add to my words
            </Button>
          </>
        )}
        {item.state === 'known' && (
          <>
            <Badge tone="emerald">
              <Check className="size-3" /> You know this word
            </Badge>
            <Button size="sm" variant="ghost" className="ml-auto" icon={<Undo2 className="size-3.5" />} onClick={onUndoKnow}>
              Undo
            </Button>
          </>
        )}
        {item.state === 'saved' && (
          <Badge tone="teal">
            <Check className="size-3" /> Saved to my words
          </Badge>
        )}
      </div>
    </Card>
  )
}
