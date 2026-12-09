/**
 * Pronunciation: dictionary audio when we have it, otherwise the browser's speech synthesis.
 */
import { getCached } from './dictionary'

let voice: SpeechSynthesisVoice | null = null

export function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'
}

/** Prefers an American, then a British, then any English voice. */
function pickVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices()
  const lang = (v: SpeechSynthesisVoice) => v.lang.replace('_', '-').toLowerCase()
  return (
    voices.find((v) => lang(v) === 'en-us') ??
    voices.find((v) => lang(v) === 'en-gb') ??
    voices.find((v) => lang(v).startsWith('en')) ??
    null
  )
}

if (canSpeak()) {
  // Voices often load after the page; pick again when they arrive.
  voice = pickVoice()
  window.speechSynthesis.addEventListener('voiceschanged', () => {
    voice = pickVoice()
  })
}

/** Reads English text aloud with the browser voice. */
export function speak(text: string, rate = 0.9): void {
  if (!canSpeak() || !text.trim()) return
  const utterance = new SpeechSynthesisUtterance(text)
  voice ??= pickVoice()
  if (voice) utterance.voice = voice
  utterance.lang = voice?.lang ?? 'en-US'
  utterance.rate = rate
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(utterance)
}

/** Says one word: dictionary audio if known (passed in or cached), else the browser voice. */
export function pronounce(word: string, audioUrl?: string): void {
  const cached = getCached(word)
  const url = audioUrl ?? (cached?.status === 'ok' ? cached.entry.audio : undefined)
  if (!url) {
    speak(word)
    return
  }
  if (canSpeak()) window.speechSynthesis.cancel()
  new Audio(url).play().catch(() => speak(word))
}
