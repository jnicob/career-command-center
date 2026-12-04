import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import { fetchOpportunities, fetchStageCatalog } from "./client";
import type { StageCode, StageGroup } from "./schemas";

export interface OpportunityListFilterKey {
  readonly limit: number;
  readonly cursor: string | null;
  readonly stages: readonly StageCode[];
  readonly groups: readonly StageGroup[];
  readonly q: string;
  readonly profileFocus: string;
  readonly source: string;
  readonly hasReminder: boolean;
  readonly staleOnly: boolean;
  readonly dateFrom: string;
  readonly dateTo: string;
}

export const stageKeys = {
  all: ["stages"] as const,
  catalog: () => [...stageKeys.all, "catalog"] as const,
};

export const opportunityKeys = {
  all: ["opportunities"] as const,
  lists: () => [...opportunityKeys.all, "list"] as const,
  list: (params: OpportunityListFilterKey) =>
    [...opportunityKeys.lists(), params] as const,
};

export function stageCatalogQueryOptions() {
  return queryOptions({
    queryKey: stageKeys.catalog(),
    queryFn: ({ signal }) => fetchStageCatalog(signal),
    staleTime: 5 * 60_000,
  });
}

export function opportunityListQueryOptions(
  params: Partial<OpportunityListFilterKey> = {},
) {
  const normalized: OpportunityListFilterKey = {
    limit: params.limit ?? 100,
    cursor: params.cursor ?? null,
    stages: [...(params.stages ?? [])].sort(),
    groups: [...(params.groups ?? [])].sort(),
    q: (params.q ?? "").trim(),
    profileFocus: params.profileFocus ?? "",
    source: params.source ?? "",
    hasReminder: Boolean(params.hasReminder),
    staleOnly: Boolean(params.staleOnly),
    dateFrom: params.dateFrom ?? "",
    dateTo: params.dateTo ?? "",
  };
  return queryOptions({
    queryKey: opportunityKeys.list(normalized),
    queryFn: ({ signal }) =>
      fetchOpportunities({
        ...normalized,
        signal,
      }),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}
