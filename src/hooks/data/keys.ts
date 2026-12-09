/** All TanStack Query keys in one place. */
export const queryKeys = {
  logs: ['logs'] as const,
  challenges: ['challenges'] as const,
  words: ['words'] as const,
  settings: ['settings'] as const,
  knownWords: ['knownWords'] as const,
  dailyPick: (date: string) => ['dailyPick', date] as const,
}
