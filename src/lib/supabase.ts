import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !publishableKey) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY. Copy .env.example to .env and fill them in.')
}

/**
 * The only Supabase client in the app. Only services (src/services) use it.
 * Uses the publishable key: safe in the browser, because Row Level Security protects the data.
 */
export const supabase = createClient<Database>(url, publishableKey, {
  auth: {
    // PKCE: the magic link returns with ?code=..., which works with any router.
    flowType: 'pkce',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  // Look up fetch on every call (not once at startup), so network failures can be simulated in tests.
  global: { fetch: (...args: Parameters<typeof fetch>) => window.fetch(...args) },
})
