import { useState, type FormEvent } from 'react'
import { CHALLENGE_STATUS_LABEL, PLATFORM_LABEL, type Challenge, type ChallengeStatus, type Platform } from '../types'
import { Modal } from '../components/Modal'
import { Button, Chips, Field, Input, Select } from '../components/ui'
import { useSaveChallenge } from '../hooks/data/useChallenges'
import { todayKey } from '../lib/date'
import { uid } from '../lib/id'

const FORM_ID = 'challenge-form'

export const DIFFICULTY_OPTIONS: Record<Platform, string[]> = {
  codewars: ['8 kyu', '7 kyu', '6 kyu', '5 kyu', '4 kyu', '3 kyu', '2 kyu', '1 kyu'],
  exercism: ['Easy', 'Medium', 'Hard'],
  jsinfo: ['Importance 1', 'Importance 2', 'Importance 3', 'Importance 4', 'Importance 5'],
}

const PLATFORMS = Object.keys(PLATFORM_LABEL) as Platform[]
const STATUSES = Object.keys(CHALLENGE_STATUS_LABEL) as ChallengeStatus[]

export function ChallengeForm({ initial, onClose }: { initial?: Challenge; onClose: () => void }) {
  const { mutate: saveChallenge } = useSaveChallenge()
  const [date, setDate] = useState(initial?.date ?? todayKey())
  const [name, setName] = useState(initial?.name ?? '')
  const [platform, setPlatform] = useState<Platform>(initial?.platform ?? 'codewars')
  const [difficulty, setDifficulty] = useState(initial?.difficulty ?? '8 kyu')
  const [url, setUrl] = useState(initial?.url ?? '')
  const [status, setStatus] = useState<ChallengeStatus>(initial?.status ?? 'solved')

  const changePlatform = (p: Platform) => {
    setPlatform(p)
    // Keep a custom difficulty, but swap a default one for the new platform.
    const allDefaults = Object.values(DIFFICULTY_OPTIONS).flat()
    if (!difficulty || allDefaults.includes(difficulty)) setDifficulty(DIFFICULTY_OPTIONS[p][0] ?? '')
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    saveChallenge({
      id: initial?.id ?? uid(),
      date,
      name: name.trim(),
      platform,
      difficulty: difficulty.trim(),
      url: url.trim(),
      status,
    })
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? 'Edit challenge' : 'New challenge'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form={FORM_ID} disabled={!name.trim()}>
            Save challenge
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={submit} className="space-y-4">
        <Field label="Name">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Vowel Count" autoFocus={!initial} required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Platform">
            <Select value={platform} onChange={(e) => changePlatform(e.target.value as Platform)}>
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {PLATFORM_LABEL[p]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Difficulty">
            <Input value={difficulty} onChange={(e) => setDifficulty(e.target.value)} list="difficulty-list" placeholder="e.g. 8 kyu" />
            <datalist id="difficulty-list">
              {DIFFICULTY_OPTIONS[platform].map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </Field>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_10rem]">
          <Field label="Link" hint="optional">
            <Input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
          </Field>
          <Field label="Date">
            <Input type="date" value={date} max={todayKey()} onChange={(e) => setDate(e.target.value)} required />
          </Field>
        </div>
        <div>
          <div className="mb-1.5 text-xs font-medium text-muted">Status</div>
          <Chips options={STATUSES.map((s) => ({ value: s, label: CHALLENGE_STATUS_LABEL[s] }))} value={status} onChange={setStatus} />
        </div>
      </form>
    </Modal>
  )
}
