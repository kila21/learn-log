import { AlertTriangle, RotateCw } from 'lucide-react'
import { Button, Card, cx } from './ui'
import { errorMessage } from '../services/errors'

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('animate-pulse rounded-lg bg-surface-2', className)} aria-hidden />
}

/** A list of card-shaped placeholders. */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-label="Loading" role="status">
      {Array.from({ length: rows }, (_, i) => (
        <Card key={i} className="flex gap-3.5 p-4 sm:p-5">
          <Skeleton className="size-9 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2.5 pt-1">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </Card>
      ))}
    </div>
  )
}

/** A grid of card placeholders (Words, Today's words). */
export function GridSkeleton({ cards = 6, className }: { cards?: number; className?: string }) {
  return (
    <div className={cx('grid gap-3 sm:grid-cols-2 xl:grid-cols-3', className)} aria-label="Loading" role="status">
      {Array.from({ length: cards }, (_, i) => (
        <Card key={i} className="space-y-2.5 p-4">
          <div className="flex justify-between">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-5 w-14 rounded-full" />
          </div>
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-3/4" />
        </Card>
      ))}
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading" role="status">
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-40" />
        <Skeleton className="h-8 w-56" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <Skeleton className="h-72 rounded-2xl" />
        <div className="space-y-4">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-20 rounded-2xl" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-48 rounded-2xl" />
    </div>
  )
}

/** Shown when loading failed and there is nothing to show yet. */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div className="flex animate-fade-up flex-col items-center rounded-2xl border border-dashed border-rose-400/30 px-6 py-12 text-center">
      <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-rose-500/10 text-rose-500 ring-1 ring-rose-500/20">
        <AlertTriangle className="size-6" />
      </div>
      <h3 className="font-semibold">Could not load your data</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{errorMessage(error)}</p>
      <Button className="mt-5" icon={<RotateCw className="size-4" />} onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}
