import { useState } from 'react'
import { CloudUpload } from 'lucide-react'
import { Button } from '../../components/ui'
import { ConfirmDialog } from '../../components/Modal'
import { toast } from '../../components/Toast'
import { clearLegacyData, loadLegacyData } from '../../lib/storage'
import { useImportData } from '../../hooks/data/useBackup'
import type { AppData } from '../../types'

const DISMISS_KEY = 'learnlog:import-dismissed'

function summarize(data: AppData) {
  return {
    words: data.words.filter((w) => !w.sample).length,
    logs: data.logs.filter((l) => !l.sample).length,
    challenges: data.challenges.filter((c) => !c.sample).length,
    known: data.knownWords.length,
  }
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/**
 * One-time move of data saved in this browser (before the cloud version) into the user's account.
 * The old data is removed from the browser only after the import succeeded.
 */
export function ImportBanner() {
  const [legacy, setLegacy] = useState(() => loadLegacyData())
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem(DISMISS_KEY) === '1')
  const [confirming, setConfirming] = useState(false)
  const importData = useImportData()

  if (!legacy || dismissed) return null
  const c = summarize(legacy)
  if (c.words + c.logs + c.challenges + c.known === 0) return null

  const parts = [
    c.words && plural(c.words, 'word'),
    c.logs && plural(c.logs, 'study log'),
    c.challenges && plural(c.challenges, 'challenge'),
    c.known && plural(c.known, 'known word'),
  ].filter(Boolean)

  const run = () => {
    importData.mutate(
      { data: legacy, replace: false },
      {
        onSuccess: ({ counts }) => {
          clearLegacyData()
          setLegacy(null)
          toast.success(
            'Your old data is in the cloud',
            `Imported ${plural(counts.words, 'word')}, ${plural(counts.logs, 'study log')}, ${plural(counts.challenges, 'challenge')}, ${plural(counts.known_words, 'known word')}.`,
          )
        },
      },
    )
  }

  return (
    <div className="flex animate-fade-up flex-col gap-3 rounded-2xl border border-teal-400/25 bg-teal-400/8 px-4 py-3.5 text-sm sm:flex-row sm:items-center">
      <CloudUpload className="hidden size-5 shrink-0 text-teal-500 sm:block" />
      <p className="flex-1 text-muted">
        <span className="font-medium text-ink">This browser still has data from before the cloud version:</span> {parts.join(', ')}.
      </p>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            sessionStorage.setItem(DISMISS_KEY, '1')
            setDismissed(true)
          }}
        >
          Not now
        </Button>
        <Button size="sm" variant="primary" onClick={() => setConfirming(true)} disabled={importData.isPending}>
          {importData.isPending ? 'Importing…' : 'Import my old data to the cloud'}
        </Button>
      </div>
      <ConfirmDialog
        open={confirming}
        title="Import your old data?"
        message={`${parts.join(', ')} will be added to your account. Your current cloud data stays. After a successful import, the old copy is removed from this browser.`}
        confirmLabel="Import"
        danger={false}
        onConfirm={run}
        onClose={() => setConfirming(false)}
      />
    </div>
  )
}
