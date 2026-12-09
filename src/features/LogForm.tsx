import { useState, type FormEvent } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import type { Chapter, LogEntry } from '../types'
import { Modal } from '../components/Modal'
import { Button, Field, IconButton, Input, Textarea } from '../components/ui'
import { useSaveLogEntry } from '../hooks/data/useLogs'
import { todayKey } from '../lib/date'
import { uid } from '../lib/id'

const FORM_ID = 'log-form'

export function LogForm({ initial, onClose }: { initial?: LogEntry; onClose: () => void }) {
  const { mutate: saveLog } = useSaveLogEntry()
  const [date, setDate] = useState(initial?.date ?? todayKey())
  const [minutes, setMinutes] = useState(String(initial?.minutes ?? 30))
  const [note, setNote] = useState(initial?.note ?? '')
  const [chapters, setChapters] = useState<Chapter[]>(
    initial?.chapters.length ? initial.chapters : [{ id: uid(), title: '', url: '' }],
  )

  const updateChapter = (id: string, patch: Partial<Chapter>) =>
    setChapters((list) => list.map((c) => (c.id === id ? { ...c, ...patch } : c)))

  const cleanChapters = chapters
    .map((c) => ({ ...c, title: c.title.trim(), url: c.url?.trim() || undefined }))
    .filter((c) => c.title)

  const canSave = cleanChapters.length > 0 || note.trim().length > 0

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!canSave) return
    saveLog({
      id: initial?.id ?? uid(),
      date,
      chapters: cleanChapters,
      minutes: Math.max(0, Math.round(Number(minutes) || 0)),
      note: note.trim(),
    })
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? 'Edit study log' : 'New study log'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form={FORM_ID} disabled={!canSave}>
            Save log
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date">
            <Input type="date" value={date} max={todayKey()} onChange={(e) => setDate(e.target.value)} required />
          </Field>
          <Field label="Time spent" hint="minutes">
            <Input type="number" min={0} step={5} inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
          </Field>
        </div>

        <div>
          <div className="mb-1.5 text-xs font-medium text-muted">javascript.info chapters</div>
          <div className="space-y-2">
            {chapters.map((c, i) => (
              <div key={c.id} className="rounded-xl border border-line bg-surface-2/50 p-2.5">
                <div className="flex gap-2">
                  <Input
                    value={c.title}
                    onChange={(e) => updateChapter(c.id, { title: e.target.value })}
                    placeholder={`Chapter ${i + 1} title, e.g. "Closures"`}
                    autoFocus={i === 0 && !initial}
                  />
                  {chapters.length > 1 && (
                    <IconButton label="Remove chapter" onClick={() => setChapters((l) => l.filter((x) => x.id !== c.id))} className="mt-1">
                      <Trash2 className="size-4" />
                    </IconButton>
                  )}
                </div>
                <Input
                  value={c.url ?? ''}
                  onChange={(e) => updateChapter(c.id, { url: e.target.value })}
                  placeholder="Link (optional) — https://javascript.info/..."
                  type="url"
                  className="mt-2 h-9 text-xs"
                />
              </div>
            ))}
          </div>
          <Button size="sm" variant="ghost" className="mt-2" icon={<Plus className="size-4" />} onClick={() => setChapters((l) => [...l, { id: uid(), title: '', url: '' }])}>
            Add another chapter
          </Button>
        </div>

        <Field label="Note" hint="optional">
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="What did you learn? What was hard?" />
        </Field>
      </form>
    </Modal>
  )
}
