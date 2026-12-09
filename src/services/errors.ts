/** Turns Supabase / network errors into short, friendly messages for toasts. */

interface ErrorLike {
  message?: unknown
  code?: unknown
}

const isErrorLike = (e: unknown): e is ErrorLike => typeof e === 'object' && e !== null

export class ServiceError extends Error {
  readonly code: string | undefined

  constructor(message: string, code?: string) {
    super(message)
    this.name = 'ServiceError'
    this.code = code
  }
}

const FRIENDLY: Record<string, string> = {
  '42501': 'You don’t have permission to do this. Try signing in again.',
  '23505': 'This item already exists.',
  '23514': 'Some values are not valid.',
  '23503': 'A linked item is missing. Refresh the page and try again.',
  PGRST301: 'Your session has expired. Please sign in again.',
}

export function toServiceError(error: unknown): ServiceError {
  if (error instanceof ServiceError) return error
  const message = isErrorLike(error) && typeof error.message === 'string' ? error.message : String(error)
  const code = isErrorLike(error) && typeof error.code === 'string' ? error.code : undefined
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(message)) {
    return new ServiceError('No connection. Check your internet and try again.', 'NETWORK')
  }
  return new ServiceError((code && FRIENDLY[code]) || message || 'Something went wrong.', code)
}

/** Throws a friendly error if Supabase returned one. */
export function check(error: unknown): void {
  if (error) throw toServiceError(error)
}

export function errorMessage(error: unknown): string {
  return toServiceError(error).message
}
