import { useQuery } from '@tanstack/react-query'
import type { Challenge } from '../../types'
import { deleteChallenge, fetchChallenges, saveChallenge } from '../../services/challenges'
import { queryKeys } from './keys'
import { byDateDesc, removeById, upsertById, useOptimisticMutation } from './optimistic'

export function useChallenges() {
  return useQuery({ queryKey: queryKeys.challenges, queryFn: fetchChallenges })
}

export function useSaveChallenge() {
  return useOptimisticMutation<Challenge[], Challenge>({
    queryKey: queryKeys.challenges,
    mutationFn: saveChallenge,
    apply: (list, c) => byDateDesc(upsertById(list, c)),
    errorTitle: 'Could not save the challenge',
  })
}

export function useDeleteChallenge() {
  return useOptimisticMutation<Challenge[], string>({
    queryKey: queryKeys.challenges,
    mutationFn: deleteChallenge,
    apply: removeById,
    errorTitle: 'Could not delete the challenge',
  })
}
