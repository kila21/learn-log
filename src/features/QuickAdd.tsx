import { createContext, useContext, useState, type ReactNode } from 'react'
import { QuickChapterForm } from './QuickChapterForm'
import { ChallengeForm } from './ChallengeForm'
import { WordForm } from './WordForm'

type Kind = 'chapter' | 'challenge' | 'word'

const QuickAddContext = createContext<((kind: Kind) => void) | null>(null)

/** Lets any page open the "add chapter / challenge / word" dialogs. */
export function QuickAddProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<Kind | null>(null)
  const close = () => setOpen(null)
  return (
    <QuickAddContext.Provider value={setOpen}>
      {children}
      {open === 'chapter' && <QuickChapterForm onClose={close} />}
      {open === 'challenge' && <ChallengeForm onClose={close} />}
      {open === 'word' && <WordForm onClose={close} />}
    </QuickAddContext.Provider>
  )
}

export function useQuickAdd(): (kind: Kind) => void {
  const ctx = useContext(QuickAddContext)
  if (!ctx) throw new Error('useQuickAdd must be used inside <QuickAddProvider>')
  return ctx
}
