import { NavLink } from 'react-router-dom'
import { BookOpenCheck, Brain, Languages, LayoutDashboard, Moon, Settings, Sparkles, Sun, type LucideIcon } from 'lucide-react'
import { useTodayWords } from '../features/daily/useTodayWords'
import { dueWordCount } from '../lib/srs'
import { useTheme } from '../store/ThemeContext'
import { useWords } from '../hooks/data/useWords'
import { cx } from './ui'

interface NavItem {
  to: string
  label: string
  short: string
  icon: LucideIcon
}

export const NAV: NavItem[] = [
  { to: '/', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
  { to: '/daily', label: "Today's words", short: 'Daily', icon: Sparkles },
  { to: '/progress', label: 'Progress', short: 'Progress', icon: BookOpenCheck },
  { to: '/words', label: 'English words', short: 'Words', icon: Languages },
  { to: '/review', label: 'Review', short: 'Review', icon: Brain },
  { to: '/settings', label: 'Settings', short: 'Settings', icon: Settings },
]

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-teal-300 to-emerald-500 text-teal-950 shadow-[0_6px_20px_-6px_rgb(20_184_166/0.7)]">
        <svg viewBox="0 0 32 32" className="size-5" aria-hidden>
          <path d="M9 7v17h15" stroke="currentColor" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="20" cy="12" r="3.2" fill="currentColor" />
        </svg>
      </div>
      <div className="leading-tight">
        <div className="font-semibold tracking-tight">Learn Log</div>
        <div className="text-[11px] text-muted">JS · TS · English</div>
      </div>
    </div>
  )
}

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
      className={cx('grid size-9 place-items-center rounded-xl text-muted transition hover:bg-surface-2 hover:text-ink', className)}
    >
      {dark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
    </button>
  )
}

export function Sidebar() {
  const { data: words = [] } = useWords()
  const reviewCount = dueWordCount(words)
  const today = useTodayWords()
  const badges: Record<string, number> = { '/review': reviewCount, '/daily': today.total - today.done }

  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-surface/60 px-4 py-6 backdrop-blur md:flex">
      <div className="flex items-center justify-between px-2">
        <Logo />
        <ThemeToggle />
      </div>
      <nav className="mt-10 flex flex-col gap-1">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cx(
                'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                isActive ? 'bg-teal-400/12 text-teal-700 dark:text-teal-300' : 'text-muted hover:bg-surface-2 hover:text-ink',
              )
            }
          >
            <Icon className="size-[18px]" />
            <span className="flex-1">{label}</span>
            {(badges[to] ?? 0) > 0 && (
              <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] text-muted ring-1 ring-line">{badges[to]}</span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto rounded-2xl border border-line bg-surface-2/60 p-4 text-xs leading-relaxed text-muted">
        <p className="font-medium text-ink">Daily plan</p>
        <ol className="mt-1.5 list-inside list-decimal space-y-0.5">
          <li>Read 30–40 min</li>
          <li>Solve 1–2 challenges</li>
          <li>Save new words</li>
        </ol>
      </div>
    </aside>
  )
}

export function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-6">
        {NAV.map(({ to, short, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cx(
                'flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition',
                isActive ? 'text-teal-600 dark:text-teal-300' : 'text-muted',
              )
            }
          >
            {({ isActive }) => (
              <>
                <span className={cx('grid h-7 w-11 place-items-center rounded-full transition', isActive && 'bg-teal-400/15')}>
                  <Icon className="size-5" />
                </span>
                {short}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
