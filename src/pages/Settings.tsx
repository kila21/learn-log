import { useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { Download, LogOut, Moon, Sun, Trash2, Upload, UserRound } from 'lucide-react'
import { DAILY_MAX, DAILY_MIN, type AppData } from '../types'
import { useTheme } from '../store/ThemeContext'
import { useAuth, useUser } from '../auth/AuthProvider'
import { readBackupFile } from '../lib/storage'
import { canSpeak, speak } from '../lib/speech'
import { ConfirmDialog } from '../components/Modal'
import { toast } from '../components/Toast'
import { Skeleton } from '../components/Skeleton'
import { Button, Card, Chips, PageHeader, cx } from '../components/ui'
import { useAppData } from '../hooks/data/useAppData'
import { useUpdateSettings } from '../hooks/data/useSettings'
import { useClearKnown } from '../hooks/data/useTodayData'
import { useDeleteAllData, useExportData, useImportData } from '../hooks/data/useBackup'
import { errorMessage } from '../services/errors'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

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
  const data = useAppData()
  const user = useUser()
  const { signOut } = useAuth()
  const { theme, toggle } = useTheme()
  const { update: updateSettings } = useUpdateSettings()
  const { mutate: clearKnown } = useClearKnown()
  const exportData = useExportData()
  const importData = useImportData()
  const deleteAll = useDeleteAllData()
  const fileRef = useRef<HTMLInputElement>(null)
  const [pendingImport, setPendingImport] = useState<AppData | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      setPendingImport(await readBackupFile(file))
    } catch (err) {
      toast.error('Could not read the file', errorMessage(err))
    }
  }

  const onSignOut = async () => {
    setSigningOut(true)
    try {
      await signOut()
    } catch (err) {
      toast.error('Could not sign out', errorMessage(err))
      setSigningOut(false)
    }
  }

  const count = (n: number) => (data.isLoading ? '…' : String(n))

  return (
    <div>
      <PageHeader title="Settings" subtitle="Account, preferences and backups." />

      <div className="space-y-4">
        <Card className="divide-y divide-line">
          <Row title="Account" text={`Signed in as ${user.email ?? 'unknown'}. Your data is saved in the cloud and syncs across your devices.`}>
            <div className="hidden size-9 place-items-center rounded-full bg-surface-2 text-muted ring-1 ring-line sm:grid">
              <UserRound className="size-4" />
            </div>
            <Button icon={<LogOut className="size-4" />} onClick={onSignOut} disabled={signingOut}>
              {signingOut ? 'Signing out…' : 'Sign out'}
            </Button>
          </Row>
        </Card>

        <Card className="divide-y divide-line">
          <Row title="Appearance" text={theme === 'dark' ? 'Dark mode is on (this device).' : 'Light mode is on (this device).'}>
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
            {data.isLoading ? (
              <Skeleton className="h-7 w-12 rounded-full" />
            ) : (
              <Switch
                checked={data.settings.autoSpeak}
                onChange={(autoSpeak) => updateSettings({ autoSpeak })}
                label="Play pronunciation automatically in review"
              />
            )}
          </Row>
        </Card>

        <Card className="divide-y divide-line">
          <Row title="Today's words" text="How many new words to show each day. A new number applies to today's list at once.">
            {data.isLoading ? (
              <Skeleton className="h-9 w-72 rounded-xl" />
            ) : (
              <Chips<string>
                options={Array.from({ length: DAILY_MAX - DAILY_MIN + 1 }, (_, i) => String(DAILY_MIN + i)).map((n) => ({ value: n, label: n }))}
                value={String(data.settings.dailyCount)}
                onChange={(n) => updateSettings({ dailyCount: Number(n) })}
              />
            )}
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
              onClick={() => clearKnown(undefined, { onSuccess: () => toast.success('Known words reset', 'They can be picked again.') })}
            >
              Reset
            </Button>
          </Row>
        </Card>

        <Card className="divide-y divide-line">
          <Row
            title="Download a backup"
            text={`Your data is safe in the cloud. A JSON file is an extra copy you control. (${count(data.logs.length)} logs, ${count(data.challenges.length)} challenges, ${count(data.words.length)} words)`}
          >
            <Button variant="primary" icon={<Download className="size-4" />} onClick={() => exportData.mutate()} disabled={exportData.isPending}>
              {exportData.isPending ? 'Exporting…' : 'Export'}
            </Button>
          </Row>
          <Row title="Restore from a backup" text="Load a JSON file you exported before. This replaces your current data.">
            <Button icon={<Upload className="size-4" />} onClick={() => fileRef.current?.click()} disabled={importData.isPending}>
              {importData.isPending ? 'Importing…' : 'Import'}
            </Button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFile} />
          </Row>
        </Card>

        <Card className="divide-y divide-line">
          <Row title="Delete all data" text="Remove every log, challenge, word and known word from your account.">
            <Button variant="danger" icon={<Trash2 className="size-4" />} onClick={() => setConfirmReset(true)} disabled={deleteAll.isPending}>
              {deleteAll.isPending ? 'Deleting…' : 'Delete all'}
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
              <b className="text-ink">{pendingImport.words.length}</b> words. Your current data will be replaced. If anything goes wrong, nothing is changed. Tip:
              export first if you are not sure.
            </>
          )
        }
        onClose={() => setPendingImport(null)}
        onConfirm={() => {
          if (!pendingImport) return
          importData.mutate(
            { data: pendingImport, replace: true },
            {
              onSuccess: ({ counts }) =>
                toast.success('Backup imported', `${plural(counts.words, 'word')}, ${plural(counts.logs, 'log')}, ${plural(counts.challenges, 'challenge')}.`),
            },
          )
        }}
      />
      <ConfirmDialog
        open={confirmReset}
        title="Delete all data?"
        confirmLabel="Delete everything"
        message="All logs, challenges, words and known words will be removed from your account, on every device. This cannot be undone. Export a backup first if you want to keep them."
        onClose={() => setConfirmReset(false)}
        onConfirm={() => deleteAll.mutate()}
      />
    </div>
  )
}
