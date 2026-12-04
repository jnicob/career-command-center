import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  type AddOpportunityQAPayload,
  type CreateOpportunityPayload,
  type StageTransitionPayload,
  type UpdateOpportunityPayload,
  addOpportunityQA,
  createOpportunity,
  deleteOpportunityQA,
  markStaleAsGhosted,
  transitionOpportunityStage,
  updateOpportunity,
} from "../api/client";
import { insightsKeys, opportunityKeys, qaKeys, reminderKeys } from "../api/queries";
import type { OpportunityDetail } from "../api/schemas";

export function useStageTransitionMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: StageTransitionPayload) => transitionOpportunityStage(payload),
    onSuccess: async (_data, variables) => {
      onSuccessCallback?.();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: opportunityKeys.lists() }),
        queryClient.invalidateQueries({
          queryKey: opportunityKeys.detail(variables.opportunityId),
        }),
        queryClient.invalidateQueries({ queryKey: reminderKeys.all }),
        queryClient.invalidateQueries({ queryKey: insightsKeys.all }),
      ]);
    },
  });
}

export function useMarkGhostedMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (options: { opportunityIds?: readonly string[]; applyAll?: boolean }) =>
      markStaleAsGhosted(options),
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: opportunityKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: reminderKeys.all }),
        ...result.updatedIds.map((id) =>
          queryClient.invalidateQueries({ queryKey: opportunityKeys.detail(id) }),
        ),
      ]);
    },
  });
}

export function useCreateOpportunityMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateOpportunityPayload) => createOpportunity(payload),
    onSuccess: async () => {
      onSuccessCallback?.();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: opportunityKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: qaKeys.all }),
        queryClient.invalidateQueries({ queryKey: reminderKeys.all }),
        queryClient.invalidateQueries({ queryKey: insightsKeys.all }),
      ]);
    },
  });
}

export function useUpdateOpportunityMutation(
  onSuccessCallback?: (updated: OpportunityDetail) => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateOpportunityPayload) => updateOpportunity(payload),
    onSuccess: async (updated) => {
      queryClient.setQueryData(opportunityKeys.detail(updated.id), updated);
      onSuccessCallback?.(updated);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: opportunityKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: qaKeys.all }),
        queryClient.invalidateQueries({ queryKey: reminderKeys.all }),
        queryClient.invalidateQueries({ queryKey: insightsKeys.all }),
      ]);
    },
  });
}

export function useAddOpportunityQAMutation(
  onSuccessCallback?: (updated: OpportunityDetail) => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AddOpportunityQAPayload) => addOpportunityQA(payload),
    onSuccess: async (updated) => {
      queryClient.setQueryData(opportunityKeys.detail(updated.id), updated);
      onSuccessCallback?.(updated);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: opportunityKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: qaKeys.all }),
      ]);
    },
  });
}

export function useDeleteOpportunityQAMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: { opportunityId: string; qaIndex: number }) =>
      deleteOpportunityQA(params.opportunityId, params.qaIndex),
    onSuccess: async (updated) => {
      queryClient.setQueryData(opportunityKeys.detail(updated.id), updated);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: opportunityKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: qaKeys.all }),
      ]);
    },
  });
}
