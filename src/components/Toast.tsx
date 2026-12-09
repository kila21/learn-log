import { useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { cx } from './ui'

type ToastKind = 'success' | 'error' | 'info'

interface ToastItem {
  id: number
  kind: ToastKind
  title: string
  text?: string
}

/* ---------- Store (usable outside React, e.g. in TanStack Query callbacks) ---------- */

let items: ToastItem[] = []
let nextId = 1
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function dismiss(id: number): void {
  items = items.filter((t) => t.id !== id)
  emit()
}

function show(kind: ToastKind, title: string, text?: string): void {
  // Don't stack the same message twice (e.g. several failed requests while offline).
  if (items.some((t) => t.kind === kind && t.title === title && t.text === text)) return
  const id = nextId++
  items = [...items.slice(-3), { id, kind, title, text }]
  emit()
  window.setTimeout(() => dismiss(id), kind === 'error' ? 7000 : 4000)
}

export const toast = {
  success: (title: string, text?: string) => show('success', title, text),
  error: (title: string, text?: string) => show('error', title, text),
  info: (title: string, text?: string) => show('info', title, text),
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/* ---------- View ---------- */

const ICON = { success: CheckCircle2, error: AlertTriangle, info: Info }
const TONE: Record<ToastKind, string> = {
  success: 'text-emerald-500',
  error: 'text-rose-500',
  info: 'text-sky-500',
}

export function Toaster() {
  const list = useSyncExternalStore(subscribe, () => items)
  return createPortal(
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 px-4 md:inset-x-auto md:right-6 md:bottom-6 md:items-end"
    >
      {list.map((t) => {
        const Icon = ICON[t.kind]
        return (
          <div
            key={t.id}
            role={t.kind === 'error' ? 'alert' : 'status'}
            className="pointer-events-auto flex w-full max-w-sm animate-sheet items-start gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-2xl"
          >
            <Icon className={cx('mt-0.5 size-5 shrink-0', TONE[t.kind])} />
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-medium">{t.title}</p>
              {t.text && <p className="mt-0.5 text-muted">{t.text}</p>}
            </div>
            <button type="button" aria-label="Close" onClick={() => dismiss(t.id)} className="-mr-1 rounded-md p-1 text-muted hover:text-ink">
              <X className="size-4" />
            </button>
          </div>
        )
      })}
    </div>,
    document.body,
  )
}
