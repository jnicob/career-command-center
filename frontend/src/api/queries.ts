import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import {
  type SortDirection,
  type SortField,
  fetchEvidence,
  fetchOpportunities,
  fetchOpportunityDetail,
  fetchPipelineInsights,
  fetchQABank,
  fetchReminders,
  fetchStageCatalog,
} from "./client";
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
  readonly sortBy: SortField;
  readonly sortDir: SortDirection;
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
  details: () => [...opportunityKeys.all, "detail"] as const,
  detail: (id: string) => [...opportunityKeys.details(), id] as const,
};

export const reminderKeys = {
  all: ["reminders"] as const,
};

export const qaKeys = {
  all: ["qa"] as const,
  search: (params: { q: string; tag: string; company: string }) =>
    [...qaKeys.all, "search", params] as const,
};

export const evidenceKeys = {
  all: ["evidence"] as const,
  list: (params: { q: string; tech: string }) =>
    [...evidenceKeys.all, "list", params] as const,
};

export const insightsKeys = {
  all: ["insights"] as const,
};

export function remindersQueryOptions() {
  return queryOptions({
    queryKey: reminderKeys.all,
    queryFn: ({ signal }) => fetchReminders(signal),
    staleTime: 30_000,
  });
}

export function opportunityDetailQueryOptions(opportunityId: string) {
  return queryOptions({
    queryKey: opportunityKeys.detail(opportunityId),
    queryFn: ({ signal }) => fetchOpportunityDetail(opportunityId, signal),
    staleTime: 30_000,
  });
}

export function qaBankQueryOptions(params: { q?: string; tag?: string; company?: string } = {}) {
  const normalized = {
    q: (params.q ?? "").trim(),
    tag: (params.tag ?? "").trim(),
    company: (params.company ?? "").trim(),
  };
  return queryOptions({
    queryKey: qaKeys.search(normalized),
    queryFn: ({ signal }) => fetchQABank({ ...normalized, signal }),
    staleTime: 30_000,
  });
}

export function evidenceQueryOptions(params: { q?: string; tech?: string } = {}) {
  const normalized = {
    q: (params.q ?? "").trim(),
    tech: (params.tech ?? "").trim(),
  };
  return queryOptions({
    queryKey: evidenceKeys.list(normalized),
    queryFn: ({ signal }) => fetchEvidence({ ...normalized, signal }),
    staleTime: 60_000,
  });
}

export function pipelineInsightsQueryOptions() {
  return queryOptions({
    queryKey: insightsKeys.all,
    queryFn: ({ signal }) => fetchPipelineInsights(signal),
    staleTime: 30_000,
  });
}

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
    sortBy: params.sortBy ?? "last_activity_at",
    sortDir: params.sortDir ?? "desc",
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
