import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { getSession, onSessionChange, signOut as signOutService, readAuthRedirect, clearAuthRedirect } from '../services/auth'

type AuthState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; session: Session; user: User }

interface AuthContextValue {
  state: AuthState
  /** Why the last sign-in link failed, shown on the login page. */
  linkError: string | null
  clearLinkError: () => void
  signOut: () => Promise<void>
}

const LINK_FAILED = 'This sign-in link did not work. A link works once, for about an hour, and only in the browser where you asked for it.'

// Read once per page load, outside React, so StrictMode's double effects see the same value.
const redirect = readAuthRedirect()

const AuthContext = createContext<AuthContextValue | null>(null)

const toState = (session: Session | null): AuthState =>
  session ? { status: 'signedIn', session, user: session.user } : { status: 'signedOut' }

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [state, setState] = useState<AuthState>({ status: 'loading' })
  const [linkError, setLinkError] = useState<string | null>(redirect.error)

  useEffect(() => {
    let active = true
    getSession()
      .then((s) => {
        if (!active) return
        // A ?code= that did not end in a session: the link failed (wrong browser, used, or expired).
        if (!s && redirect.hadCode) setLinkError((e) => e ?? LINK_FAILED)
        clearAuthRedirect()
        setState(toState(s))
      })
      .catch(() => {
        if (!active) return
        if (redirect.hadCode) setLinkError((e) => e ?? LINK_FAILED)
        clearAuthRedirect()
        setState({ status: 'signedOut' })
      })
    const unsubscribe = onSessionChange((s) => {
      setState((prev) => {
        // A different user (or signed out): never show the previous user's cached data.
        const prevId = prev.status === 'signedIn' ? prev.user.id : null
        if (prevId !== (s?.user.id ?? null)) qc.clear()
        return toState(s)
      })
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [qc])

  const signOut = async () => {
    await signOutService()
    qc.clear()
  }

  const clearLinkError = () => setLinkError(null)

  return <AuthContext.Provider value={{ state, linkError, clearLinkError, signOut }}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

/** The signed-in user. Only use below <RequireAuth>. */
export function useUser(): User {
  const { state } = useAuth()
  if (state.status !== 'signedIn') throw new Error('useUser needs a signed-in user')
  return state.user
}
