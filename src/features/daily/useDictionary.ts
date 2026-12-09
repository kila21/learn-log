import { useCallback, useEffect, useState } from 'react'
import { getCached, lookup, type DictResult } from '../../lib/dictionary'

export type DictState = DictResult | { status: 'loading' } | { status: 'error'; offline: boolean }

export function useDictionary(word: string): { state: DictState; retry: () => void } {
  const [state, setState] = useState<DictState>(() => getCached(word) ?? { status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    const cached = getCached(word)
    if (cached) {
      setState(cached)
      return
    }
    setState({ status: 'loading' })
    lookup(word)
      .then((result) => {
        if (alive) setState(result)
      })
      .catch(() => {
        if (alive) setState({ status: 'error', offline: !navigator.onLine })
      })
    return () => {
      alive = false
    }
  }, [word, attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return { state, retry }
}
