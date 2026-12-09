import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { check } from './errors'

export async function getSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession()
  check(error)
  return data.session
}

export function onSessionChange(cb: (session: Session | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => cb(session))
  return () => data.subscription.unsubscribe()
}

/** Sends an email with a sign-in link. Creates the account on first use. */
export async function sendMagicLink(email: string): Promise<void> {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin, shouldCreateUser: true },
  })
  check(error)
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut()
  check(error)
}

const REDIRECT_KEYS = ['code', 'error', 'error_code', 'error_description']

/** What the sign-in link left in the URL: ?code=… on success, error=… (query or hash) on failure. Only reads. */
export function readAuthRedirect(): { hadCode: boolean; error: string | null } {
  const url = new URL(window.location.href)
  const hash = new URLSearchParams(url.hash.slice(1))
  const get = (key: string) => url.searchParams.get(key) ?? hash.get(key)
  const errorCode = get('error_code')
  const hasError = get('error') !== null || errorCode !== null
  return {
    hadCode: url.searchParams.has('code'),
    error: !hasError
      ? null
      : errorCode === 'otp_expired'
        ? 'This sign-in link has expired or was already used. Send a new one.'
        : get('error_description') || 'This sign-in link did not work. Send a new one.',
  }
}

/**
 * Removes the sign-in parameters from the address bar, so a reload or a copied URL never carries them.
 * Call it only after supabase-js has finished reading them (after getSession resolves).
 */
export function clearAuthRedirect(): void {
  const url = new URL(window.location.href)
  const hash = new URLSearchParams(url.hash.slice(1))
  const inQuery = REDIRECT_KEYS.some((k) => url.searchParams.has(k))
  const inHash = hash.has('error') || hash.has('error_code')
  if (!inQuery && !inHash) return
  REDIRECT_KEYS.forEach((k) => url.searchParams.delete(k))
  if (inHash) url.hash = ''
  window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
}
