import { useState, type MouseEvent } from 'react'
import { Volume2 } from 'lucide-react'
import { canSpeak, pronounce, speak } from '../lib/speech'
import { cx } from './ui'

interface Props {
  /** The word or sentence to say. */
  text: string
  /** 'word' tries dictionary audio first; 'sentence' always uses the browser voice. */
  kind?: 'word' | 'sentence'
  audio?: string
  size?: 'sm' | 'md'
  className?: string
}

export function SpeakButton({ text, kind = 'word', audio, size = 'md', className }: Props) {
  const [playing, setPlaying] = useState(false)
  if (!canSpeak() && !audio) return null

  const onClick = (e: MouseEvent) => {
    // Buttons can sit inside clickable cards: don't trigger the card too.
    e.stopPropagation()
    e.preventDefault()
    if (kind === 'word') pronounce(text, audio)
    else speak(text)
    setPlaying(true)
    window.setTimeout(() => setPlaying(false), 900)
  }

  const label = kind === 'word' ? `Play pronunciation of ${text}` : 'Read the sentence aloud'
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cx(
        'relative z-10 inline-grid shrink-0 place-items-center rounded-xl text-muted transition hover:text-ink active:scale-95 focus-visible:outline-2 focus-visible:outline-teal-400',
        size === 'md' ? 'size-9 bg-surface-2 ring-1 ring-line hover:ring-teal-400/40' : 'size-7 hover:bg-surface-2',
        playing && 'text-teal-500 ring-teal-400/50',
        className,
      )}
    >
      <Volume2 className={cx(size === 'md' ? 'size-[18px]' : 'size-3.5', playing && 'animate-pulse')} />
    </button>
  )
}
