import { useState, type FormEvent } from 'react'
import { Modal } from '../components/Modal'
import { Button, Field, Input } from '../components/ui'
import { useAddChapterToday } from '../hooks/data/useLogs'

const FORM_ID = 'quick-chapter-form'

/** Fast way to add one chapter to today's log. */
export function QuickChapterForm({ onClose }: { onClose: () => void }) {
  const { addChapter: addChapterToday } = useAddChapterToday()
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [minutes, setMinutes] = useState('30')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    addChapterToday({ title: title.trim(), url: url.trim() || undefined }, Math.max(0, Math.round(Number(minutes) || 0)))
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Add a chapter for today"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form={FORM_ID} disabled={!title.trim()}>
            Add chapter
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={submit} className="space-y-4">
        <Field label="Chapter title">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder='e.g. "Closures"' autoFocus required />
        </Field>
        <div className="grid grid-cols-[1fr_7rem] gap-3">
          <Field label="Link" hint="optional">
            <Input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://javascript.info/..." />
          </Field>
          <Field label="Minutes">
            <Input type="number" min={0} step={5} inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
          </Field>
        </div>
        <p className="text-xs text-muted">This adds the chapter to today's study log. You can add a note later on the Progress page.</p>
      </form>
    </Modal>
  )
}
