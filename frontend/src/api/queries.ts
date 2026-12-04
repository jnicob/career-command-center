import { queryOptions } from "@tanstack/react-query";

import { fetchOpportunities, fetchStageCatalog } from "./client";

export interface OpportunityListFilterKey {
  readonly limit: number;
  readonly cursor: string | null;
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
  params: { limit?: number; cursor?: string | null } = {},
) {
  const normalized: OpportunityListFilterKey = {
    limit: params.limit ?? 100,
    cursor: params.cursor ?? null,
  };
  return queryOptions({
    queryKey: opportunityKeys.list(normalized),
    queryFn: ({ signal }) =>
      fetchOpportunities({
        limit: normalized.limit,
        cursor: normalized.cursor,
        signal,
      }),
    staleTime: 30_000,
  });
}
