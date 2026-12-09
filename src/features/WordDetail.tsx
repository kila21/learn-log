import { ExternalLink, Pencil, Quote, Trash2 } from 'lucide-react'
import { WORD_STATUS_LABEL, type CardState, type Word, type WordStatus } from '../types'
import { Modal } from '../components/Modal'
import { Badge, Button, Chips } from '../components/ui'
import { formatDay, formatShort, todayKey } from '../lib/date'
import { setStatusManually } from '../lib/srs'
import { SpeakButton } from '../components/SpeakButton'
import { Highlight, STATUS_TONE, cambridgeUrl } from './wordUtils'
import { useSaveWord } from '../hooks/data/useWords'

const STATUSES = Object.keys(WORD_STATUS_LABEL) as WordStatus[]

function nextReviewLabel(card: CardState | undefined): string {
  if (!card) return 'Locked'
  return card.due <= todayKey() ? 'Due today' : formatDay(card.due)
}

interface Props {
  word: Word
  onClose: () => void
  onEdit: () => void
  onDelete: () => void
}

export function WordDetail({ word, onClose, onEdit, onDelete }: Props) {
  const { mutate: saveWord } = useSaveWord()
  const { recognize, recall } = word.review
  const right = recognize.correct + (recall?.correct ?? 0)
  const total = right + recognize.wrong + (recall?.wrong ?? 0)

  return (
    <Modal
      open
      onClose={onClose}
      title="Word details"
      size="lg"
      footer={
        <>
          <Button variant="danger" icon={<Trash2 className="size-4" />} onClick={onDelete} className="mr-auto">
            Delete
          </Button>
          <Button icon={<Pencil className="size-4" />} onClick={onEdit}>
            Edit
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        <div className="rounded-2xl bg-gradient-to-br from-teal-400/12 via-transparent to-transparent p-5 ring-1 ring-line">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-3">
                <h3 className="text-3xl font-semibold tracking-tight break-words">{word.english}</h3>
                <SpeakButton text={word.english} />
              </div>
              <p className="mt-1.5 text-lg text-teal-700 dark:text-teal-300" lang="ka">
                {word.georgian}
              </p>
            </div>
            <Badge tone={STATUS_TONE[word.status]}>{WORD_STATUS_LABEL[word.status]}</Badge>
          </div>
          <a
            href={cambridgeUrl(word.english)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-surface px-3 py-1.5 text-xs font-medium ring-1 ring-line transition hover:ring-teal-400/50"
          >
            Open in Cambridge Dictionary <ExternalLink className="size-3.5" />
          </a>
        </div>

        <section>
          <h4 className="mb-2 text-xs font-semibold tracking-wider text-muted uppercase">
            Examples {word.examples.length > 0 && `(${word.examples.length})`}
          </h4>
          {word.examples.length === 0 ? (
            <p className="text-sm text-muted">No example sentences yet. Click “Edit” to add one.</p>
          ) : (
            <ul className="space-y-2.5">
              {word.examples.map((ex, i) => (
                <li key={i} className="flex gap-3 rounded-xl border border-line bg-surface-2/50 p-3.5 text-[15px] leading-relaxed">
                  <Quote className="mt-1 size-4 shrink-0 text-teal-500/70" />
                  <span className="flex-1">
                    <Highlight text={ex} word={word.english} />
                  </span>
                  <SpeakButton text={ex} kind="sentence" size="sm" className="-my-1 -mr-1.5" />
                </li>
              ))}
            </ul>
          )}
        </section>

        {word.note && (
          <section>
            <h4 className="mb-2 text-xs font-semibold tracking-wider text-muted uppercase">Note</h4>
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{word.note}</p>
          </section>
        )}

        <section className="grid gap-4 sm:grid-cols-2">
          <div>
            <h4 className="mb-2 text-xs font-semibold tracking-wider text-muted uppercase">Status</h4>
            <Chips
              options={STATUSES.map((s) => ({ value: s, label: WORD_STATUS_LABEL[s] }))}
              value={word.status}
              onChange={(status) => saveWord(setStatusManually(word, status))}
            />
          </div>
          <div>
            <h4 className="mb-2 text-xs font-semibold tracking-wider text-muted uppercase">Tags</h4>
            <div className="flex flex-wrap gap-1.5">
              {word.tags.length ? word.tags.map((t) => <Badge key={t}>#{t}</Badge>) : <span className="text-sm text-muted">No tags</span>}
            </div>
          </div>
        </section>

        <section className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          {[
            { label: 'Added', value: formatShort(word.addedAt) },
            { label: 'EN → KA next', value: nextReviewLabel(recognize) },
            { label: 'KA → EN next', value: nextReviewLabel(recall) },
            { label: 'Right answers', value: total ? `${right} of ${total}` : 'Not yet' },
          ].map((s) => (
            <div key={s.label} className="rounded-xl bg-surface-2/60 px-2 py-3 ring-1 ring-line">
              <div className="text-[11px] text-muted">{s.label}</div>
              <div className="mt-0.5 text-sm font-medium">{s.value}</div>
            </div>
          ))}
        </section>
      </div>
    </Modal>
  )
}
