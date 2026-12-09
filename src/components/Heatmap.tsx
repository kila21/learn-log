import { useEffect, useMemo, useRef } from 'react'
import { addDays, fromKey, toKey, todayKey } from '../lib/date'
import { cx } from './ui'

const LEVELS = [
  'bg-surface-2 ring-1 ring-inset ring-line',
  'bg-teal-500/25',
  'bg-teal-500/45',
  'bg-teal-500/70',
  'bg-teal-400',
]

function levelOf(count: number): number {
  if (count <= 0) return 0
  if (count === 1) return 1
  if (count <= 3) return 2
  if (count <= 5) return 3
  return 4
}

interface Cell {
  key: string
  count: number
  future: boolean
}

export function Heatmap({ activity, weeks = 53 }: { activity: Map<string, number>; weeks?: number }) {
  const scrollRef = useRef<HTMLDivElement>(null)

  const { columns, months } = useMemo(() => {
    const today = fromKey(todayKey())
    // Start on a Sunday so each column is one week.
    const start = addDays(today, -((weeks - 1) * 7 + today.getDay()))
    const cols: Cell[][] = []
    const monthLabels: Array<{ index: number; label: string }> = []
    let lastMonth = -1
    for (let w = 0; w < weeks; w++) {
      const col: Cell[] = []
      for (let d = 0; d < 7; d++) {
        const date = addDays(start, w * 7 + d)
        const key = toKey(date)
        col.push({ key, count: activity.get(key) ?? 0, future: date > today })
        if (d === 0 && date.getMonth() !== lastMonth) {
          lastMonth = date.getMonth()
          monthLabels.push({ index: w, label: date.toLocaleDateString('en-US', { month: 'short' }) })
        }
      }
      cols.push(col)
    }
    return { columns: cols, months: monthLabels }
  }, [activity, weeks])

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [])

  const CELL = 12
  const GAP = 3

  return (
    <div>
      <div ref={scrollRef} className="scrollbar-none overflow-x-auto pb-1">
        <div className="inline-flex gap-2">
          <div className="grid shrink-0 pt-5 text-[10px] text-muted" style={{ gridTemplateRows: `repeat(7, ${CELL}px)`, rowGap: GAP }}>
            {['', 'Mon', '', 'Wed', '', 'Fri', ''].map((l, i) => (
              <span key={i} className="leading-3">
                {l}
              </span>
            ))}
          </div>
          <div>
            <div className="relative mb-1.5 h-3.5 text-[10px] text-muted">
              {months.map((m) => (
                <span key={`${m.index}-${m.label}`} className="absolute" style={{ left: m.index * (CELL + GAP) }}>
                  {m.label}
                </span>
              ))}
            </div>
            <div className="flex" style={{ gap: GAP }}>
              {columns.map((col, i) => (
                <div key={i} className="flex flex-col" style={{ gap: GAP }}>
                  {col.map((cell) => (
                    <div
                      key={cell.key}
                      title={cell.future ? undefined : `${fromKey(cell.key).toDateString()}: ${cell.count} ${cell.count === 1 ? 'activity' : 'activities'}`}
                      className={cx(
                        'rounded-[3px] transition-transform hover:scale-125',
                        cell.future ? 'opacity-0' : LEVELS[levelOf(cell.count)],
                        cell.key === todayKey() && 'outline-1 outline-offset-1 outline-teal-400/70',
                      )}
                      style={{ width: CELL, height: CELL }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-muted">
        Less
        {LEVELS.map((cls, i) => (
          <span key={i} className={cx('size-2.5 rounded-[3px]', cls)} />
        ))}
        More
      </div>
    </div>
  )
}
