import { useQuery } from '@tanstack/react-query'
import type { Word } from '../../types'
import { deleteWord, fetchWords, saveWord } from '../../services/words'
import { queryKeys } from './keys'
import { removeById, upsertById, useOptimisticMutation } from './optimistic'

export function useWords() {
  return useQuery({ queryKey: queryKeys.words, queryFn: fetchWords })
}

/** Add, edit, change status, or save a review answer: all go through save_word. */
export function useSaveWord() {
  return useOptimisticMutation<Word[], Word>({
    queryKey: queryKeys.words,
    mutationFn: saveWord,
    apply: upsertById,
    errorTitle: 'Could not save the word',
  })
}

export function useDeleteWord() {
  return useOptimisticMutation<Word[], string>({
    queryKey: queryKeys.words,
    mutationFn: deleteWord,
    apply: removeById,
    errorTitle: 'Could not delete the word',
  })
}
