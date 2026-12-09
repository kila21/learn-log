import { useMemo, useState, type FormEvent } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { WORD_STATUS_LABEL, type Word, type WordStatus } from '../types'
import { Modal } from '../components/Modal'
import { Button, Chips, Field, IconButton, Input, Textarea } from '../components/ui'
import { TagInput } from '../components/TagInput'
import { useSaveWord, useWords } from '../hooks/data/useWords'
import { todayKey } from '../lib/date'
import { uid } from '../lib/id'
import { DEFAULT_TAGS } from './wordUtils'
import { newReview, setStatusManually } from '../lib/srs'

const FORM_ID = 'word-form'
const STATUSES = Object.keys(WORD_STATUS_LABEL) as WordStatus[]

interface Example {
  id: string
  text: string
}

/** Pre-filled values for a new word (e.g. from Today's words). */
export interface WordDraft {
  english: string
  examples?: string[]
  note?: string
  tags?: string[]
}

interface WordFormProps {
  /** Word to edit. */
  initial?: Word
  /** Values for a new word. Ignored when `initial` is set. */
  draft?: WordDraft
  onClose: () => void
  onSaved?: (w: Word) => void
}

const NO_WORDS: Word[] = []

export function WordForm({ initial, draft, onClose, onSaved }: WordFormProps) {
  const { data: words = NO_WORDS } = useWords()
  const { mutate: saveWord } = useSaveWord()
  const start = initial ?? draft
  const [english, setEnglish] = useState(start?.english ?? '')
  const [georgian, setGeorgian] = useState(initial?.georgian ?? '')
  const [examples, setExamples] = useState<Example[]>(
    (start?.examples?.length ? start.examples : ['']).map((text) => ({ id: uid(), text })),
  )
  const [note, setNote] = useState(start?.note ?? '')
  const [tags, setTags] = useState<string[]>(start?.tags ?? [])
  const [status, setStatus] = useState<WordStatus>(initial?.status ?? 'new')

  const tagSuggestions = useMemo(() => {
    const all = new Set<string>(DEFAULT_TAGS)
    words.forEach((w) => w.tags.forEach((t) => all.add(t)))
    return [...all]
  }, [words])

  const duplicate = useMemo(() => {
    const key = english.trim().toLowerCase()
    return key ? words.find((w) => w.id !== initial?.id && w.english.toLowerCase() === key) : undefined
  }, [english, words, initial?.id])

  const canSave = english.trim() !== '' && georgian.trim() !== ''

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!canSave) return
    const base: Word = {
      id: initial?.id ?? uid(),
      english: english.trim(),
      georgian: georgian.trim(),
      examples: examples.map((x) => x.text.trim()).filter(Boolean),
      note: note.trim(),
      tags,
      addedAt: initial?.addedAt ?? todayKey(),
      status: initial?.status ?? 'new',
      review: initial?.review ?? newReview(),
    }
    // A status picked by hand also moves the review schedule.
    const word = status === base.status ? base : setStatusManually(base, status)
    saveWord(word)
    onSaved?.(word)
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? 'Edit word' : 'New word'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form={FORM_ID} disabled={!canSave}>
            Save word
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="English word">
            <Input value={english} onChange={(e) => setEnglish(e.target.value)} placeholder="e.g. nevertheless" autoFocus={!start} autoCapitalize="none" required />
          </Field>
          <Field label="Georgian translation">
            <Input value={georgian} onChange={(e) => setGeorgian(e.target.value)} placeholder="მაგ. მიუხედავად ამისა" lang="ka" autoFocus={!initial && draft !== undefined} required />
          </Field>
        </div>
        {duplicate && (
          <p className="-mt-2 text-xs text-amber-600 dark:text-amber-400">
            You already saved “{duplicate.english}” — {duplicate.georgian}.
          </p>
        )}

        <div>
          <div className="mb-1.5 text-xs font-medium text-muted">Example sentences</div>
          <div className="space-y-2">
            {examples.map((ex, i) => (
              <div key={ex.id} className="flex gap-2">
                <Textarea
                  value={ex.text}
                  onChange={(e) => setExamples((l) => l.map((x) => (x.id === ex.id ? { ...x, text: e.target.value } : x)))}
                  placeholder={i === 0 ? 'Where did you see this word? Write the sentence here.' : 'Another example'}
                  className="min-h-14"
                  rows={2}
                />
                {examples.length > 1 && (
                  <IconButton label="Remove example" onClick={() => setExamples((l) => l.filter((x) => x.id !== ex.id))}>
                    <Trash2 className="size-4" />
                  </IconButton>
                )}
              </div>
            ))}
          </div>
          <Button size="sm" variant="ghost" className="mt-2" icon={<Plus className="size-4" />} onClick={() => setExamples((l) => [...l, { id: uid(), text: '' }])}>
            Add example
          </Button>
        </div>

        <Field label="Note" hint="optional">
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Synonyms, grammar, pronunciation…" rows={2} className="min-h-14" />
        </Field>

        <div>
          <div className="mb-1.5 text-xs font-medium text-muted">Tags</div>
          <TagInput value={tags} onChange={setTags} suggestions={tagSuggestions} />
        </div>

        <div>
          <div className="mb-1.5 text-xs font-medium text-muted">Status</div>
          <Chips options={STATUSES.map((s) => ({ value: s, label: WORD_STATUS_LABEL[s] }))} value={status} onChange={setStatus} />
        </div>
      </form>
    </Modal>
  )
}
