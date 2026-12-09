import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, Mail, MailCheck } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider'
import { Splash } from '../auth/Splash'
import { Logo, ThemeToggle } from '../components/Nav'
import { Button, Card, Field, Input } from '../components/ui'
import { sendMagicLink } from '../services/auth'
import { errorMessage } from '../services/errors'

type Step = { kind: 'email' } | { kind: 'sent'; email: string }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const RESEND_SECONDS = 60

function fromPath(state: unknown): string {
  if (typeof state === 'object' && state !== null && 'from' in state && typeof state.from === 'string' && state.from.startsWith('/')) {
    return state.from === '/login' ? '/' : state.from
  }
  return '/'
}

export function Login() {
  const { state } = useAuth()
  const location = useLocation()
  const [step, setStep] = useState<Step>({ kind: 'email' })

  if (state.status === 'loading') return <Splash />
  if (state.status === 'signedIn') return <Navigate to={fromPath(location.state)} replace />

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-5 py-4 sm:px-8">
        <Logo />
        <ThemeToggle />
      </header>
      <main className="grid flex-1 place-items-center px-4 pb-16">
        <div className="w-full max-w-sm animate-fade-up">
          {step.kind === 'email' ? (
            <EmailStep onSent={(email) => setStep({ kind: 'sent', email })} />
          ) : (
            <SentStep email={step.email} onBack={() => setStep({ kind: 'email' })} />
          )}
        </div>
      </main>
    </div>
  )
}

function ErrorText({ children }: { children: string }) {
  return (
    <p role="alert" className="flex gap-2 rounded-xl bg-rose-500/10 px-3 py-2.5 text-sm text-rose-700 ring-1 ring-rose-500/20 dark:text-rose-300">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

function EmailStep({ onSent }: { onSent: (email: string) => void }) {
  const { linkError, clearLinkError } = useAuth()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const value = email.trim().toLowerCase()
    if (!EMAIL_RE.test(value)) {
      setError('Please enter a valid email address.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await sendMagicLink(value)
      clearLinkError()
      onSent(value)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="p-6 sm:p-7">
      <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-1.5 text-sm text-muted">We’ll email you a sign-in link. No password needed.</p>
      {linkError && (
        <div className="mt-5">
          <ErrorText>{linkError}</ErrorText>
        </div>
      )}
      <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
        <Field label="Email">
          <Input
            type="email"
            autoComplete="email"
            inputMode="email"
            autoFocus
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={error ? true : undefined}
          />
        </Field>
        {error && <ErrorText>{error}</ErrorText>}
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy} icon={<Mail className="size-4" />}>
          {busy ? 'Sending…' : 'Send sign-in link'}
        </Button>
      </form>
    </Card>
  )
}

function SentStep({ email, onBack }: { email: string; onBack: () => void }) {
  const [error, setError] = useState<string | null>(null)
  const [sentAt, setSentAt] = useState(() => Date.now())
  const [now, setNow] = useState(() => Date.now())
  const wait = Math.max(0, RESEND_SECONDS - Math.floor((now - sentAt) / 1000))

  // Ticks the resend countdown.
  useEffect(() => {
    if (wait <= 0) return
    const t = window.setTimeout(() => setNow(Date.now()), 1000)
    return () => window.clearTimeout(t)
  }, [wait, now])

  const resend = async () => {
    setError(null)
    try {
      await sendMagicLink(email)
      setSentAt(Date.now())
      setNow(Date.now())
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Card className="p-6 sm:p-7">
      <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-teal-500/10 text-teal-500 ring-1 ring-teal-500/20">
        <MailCheck className="size-6" />
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">Check your email</h1>
      <p className="mt-1.5 text-sm text-muted">
        We sent a sign-in link to <span className="font-medium break-all text-ink">{email}</span>.
      </p>
      <ul className="mt-5 space-y-2 rounded-xl bg-surface-2/70 p-4 text-sm text-muted ring-1 ring-line">
        <li>
          • Open the link <b className="text-ink">on this device, in this browser</b>. A link opened somewhere else will not sign you in.
        </li>
        <li>• The link works once, for about an hour.</li>
        <li>• No email after a minute? Check your spam folder.</li>
      </ul>
      {error && (
        <div className="mt-4">
          <ErrorText>{error}</ErrorText>
        </div>
      )}
      <div className="mt-5 flex items-center justify-between text-sm">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-muted hover:text-ink">
          <ArrowLeft className="size-4" /> Other email
        </button>
        <button
          type="button"
          onClick={resend}
          disabled={wait > 0}
          className="text-teal-600 hover:underline disabled:text-muted disabled:no-underline dark:text-teal-400"
        >
          {wait > 0 ? `Resend in ${wait}s` : 'Resend email'}
        </button>
      </div>
    </Card>
  )
}
