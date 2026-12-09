import { useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Download, Moon, Sparkles, Sun, Trash2, Upload } from 'lucide-react'
import { DAILY_MAX, DAILY_MIN, type AppData } from '../types'
import { useData } from '../store/DataContext'
import { useTheme } from '../store/ThemeContext'
import { downloadJson } from '../lib/storage'
import { parseAppData } from '../lib/validate'
import { todayKey } from '../lib/date'
import { canSpeak, speak } from '../lib/speech'
import { ConfirmDialog } from '../components/Modal'
import { Button, Card, Chips, PageHeader, cx } from '../components/ui'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

type Notice = { kind: 'ok' | 'error'; text: string } | null

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx(
        'relative inline-flex h-7 w-12 items-center rounded-full ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400',
        checked ? 'bg-teal-500 ring-teal-500' : 'bg-surface-2 ring-line',
      )}
    >
      <span className={cx('inline-block size-5 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-6' : 'translate-x-1')} />
    </button>
  )
}

function Row({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="font-medium">{title}</div>
        <div className="mt-0.5 text-sm text-muted">{text}</div>
      </div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </div>
  )
}

export function Settings() {
  const { data, hasSamples, clearSamples, replaceAll, resetAll, updateSettings, clearKnown } = useData()
  const { theme, toggle } = useTheme()
  const fileRef = useRef<HTMLInputElement>(null)
  const [notice, setNotice] = useState<Notice>(null)
  const [pendingImport, setPendingImport] = useState<AppData | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const exportData = () => {
    downloadJson(data, `learn-log-${todayKey()}.json`)
    setNotice({ kind: 'ok', text: 'Backup file downloaded.' })
  }

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const parsed = parseAppData(JSON.parse(await file.text()))
      if (!parsed) throw new Error('bad shape')
      setPendingImport(parsed)
    } catch {
      setNotice({ kind: 'error', text: 'This file is not a valid Learn Log backup.' })
    }
  }

  return (
    <div>
      <PageHeader title="Settings" subtitle="Theme, backups and data." />

      {notice && (
        <div
          className={cx(
            'mb-4 flex animate-fade-up items-center gap-2 rounded-xl px-4 py-3 text-sm ring-1',
            notice.kind === 'ok' ? 'bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-300' : 'bg-rose-500/10 text-rose-700 ring-rose-500/20 dark:text-rose-300',
          )}
        >
          {notice.kind === 'ok' ? <CheckCircle2 className="size-4" /> : <AlertTriangle className="size-4" />}
          {notice.text}
        </div>
      )}

      <div className="space-y-4">
        <Card className="divide-y divide-line">
          <Row title="Appearance" text={theme === 'dark' ? 'Dark mode is on.' : 'Light mode is on.'}>
            <Button onClick={toggle} icon={theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}>
              {theme === 'dark' ? 'Use light mode' : 'Use dark mode'}
            </Button>
          </Row>
          <Row
            title="Pronunciation"
            text={
              canSpeak()
                ? 'Say the English word automatically during review. You can always press the speaker button or P.'
                : 'Your browser cannot read text aloud, so only dictionary audio will play.'
            }
          >
            <Button size="sm" variant="ghost" disabled={!canSpeak()} onClick={() => speak('Hello! This is how words will sound.')}>
              Test voice
            </Button>
            <Switch
              checked={data.settings.autoSpeak}
              onChange={(autoSpeak) => updateSettings({ autoSpeak })}
              label="Play pronunciation automatically in review"
            />
          </Row>
        </Card>

        <Card className="divide-y divide-line">
          <Row title="Today's words" text="How many new words to show each day. A new number applies to today's list at once.">
            <Chips<string>
              options={Array.from({ length: DAILY_MAX - DAILY_MIN + 1 }, (_, i) => String(DAILY_MIN + i)).map((n) => ({ value: n, label: n }))}
              value={String(data.settings.dailyCount)}
              onChange={(n) => updateSettings({ dailyCount: Number(n) })}
            />
          </Row>
          <Row
            title="Words you know"
            text={
              data.knownWords.length
                ? `${plural(data.knownWords.length, 'word')} marked “I know it”. They are never picked again.`
                : 'Words you mark “I know it” are never picked again.'
            }
          >
            <Button
              disabled={data.knownWords.length === 0}
              onClick={() => {
                clearKnown()
                setNotice({ kind: 'ok', text: 'Known words reset. They can be picked again.' })
              }}
            >
              Reset
            </Button>
          </Row>
        </Card>

        <Card className="divide-y divide-line">
          <Row
            title="Back up your data"
            text={`Your data lives only in this browser. Download a JSON file now and then. (${plural(data.logs.length, 'log')}, ${plural(data.challenges.length, 'challenge')}, ${plural(data.words.length, 'word')})`}
          >
            <Button variant="primary" icon={<Download className="size-4" />} onClick={exportData}>
              Export
            </Button>
          </Row>
          <Row title="Restore from a backup" text="Load a JSON file you exported before. This replaces the current data.">
            <Button icon={<Upload className="size-4" />} onClick={() => fileRef.current?.click()}>
              Import
            </Button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFile} />
          </Row>
        </Card>

        <Card className="divide-y divide-line">
          {hasSamples && (
            <Row title="Example data" text="The app started with some example entries. Remove them when you are ready.">
              <Button
                icon={<Sparkles className="size-4" />}
                onClick={() => {
                  clearSamples()
                  setNotice({ kind: 'ok', text: 'Example data removed.' })
                }}
              >
                Clear examples
              </Button>
            </Row>
          )}
          <Row title="Delete all data" text="Remove every log, challenge and word from this browser.">
            <Button variant="danger" icon={<Trash2 className="size-4" />} onClick={() => setConfirmReset(true)}>
              Delete all
            </Button>
          </Row>
        </Card>
      </div>

      <ConfirmDialog
        open={pendingImport !== null}
        title="Replace your data?"
        danger={false}
        confirmLabel="Import"
        message={
          pendingImport && (
            <>
              The file has <b className="text-ink">{pendingImport.logs.length}</b> logs, <b className="text-ink">{pendingImport.challenges.length}</b> challenges and{' '}
              <b className="text-ink">{pendingImport.words.length}</b> words. Your current data will be replaced. Tip: export first if you are not sure.
            </>
          )
        }
        onClose={() => setPendingImport(null)}
        onConfirm={() => {
          if (!pendingImport) return
          replaceAll(pendingImport)
          setNotice({ kind: 'ok', text: 'Backup imported.' })
        }}
      />
      <ConfirmDialog
        open={confirmReset}
        title="Delete all data?"
        confirmLabel="Delete everything"
        message="All logs, challenges and words will be removed from this browser. Export a backup first if you want to keep them."
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          resetAll()
          setNotice({ kind: 'ok', text: 'All data deleted.' })
        }}
      />
    </div>
  )
}
