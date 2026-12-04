import {
  type MarkStaleGhostedResponse,
  type OpportunityListResponse,
  type OpportunitySummary,
  type ReminderListResponse,
  type StageCatalogResponse,
  type StageCode,
  type StageGroup,
  parseApiErrorPayload,
  parseMarkStaleGhostedResponse,
  parseOpportunityListResponse,
  parseOpportunitySummaryResponse,
  parseReminderListResponse,
  parseStageCatalogResponse,
} from "./schemas";

const DEFAULT_API_BASE_URL = "http://127.0.0.1:8000";

function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL;
  if (typeof configured === "string" && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, "");
  }
  return DEFAULT_API_BASE_URL;
}

export async function fetchJson(
  path: string,
  options: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<unknown> {
  const headers: Record<string, string> = { Accept: "application/json" };
  let serializedBody: string | undefined;
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    serializedBody = JSON.stringify(options.body);
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: serializedBody,
    signal: options.signal,
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw parseApiErrorPayload(response.status, payload);
  }

  return payload;
}

export async function fetchStageCatalog(
  signal?: AbortSignal,
): Promise<StageCatalogResponse> {
  const payload = await fetchJson("/api/stages", { signal });
  return parseStageCatalogResponse(payload);
}

export type SortField =
  | "company"
  | "stage"
  | "last_activity_at"
  | "applied_at"
  | "next_action_due"
  | "score";

export type SortDirection = "asc" | "desc";

export interface OpportunityListParams {
  readonly limit?: number;
  readonly cursor?: string | null;
  readonly stages?: readonly StageCode[];
  readonly groups?: readonly StageGroup[];
  readonly q?: string;
  readonly profileFocus?: string;
  readonly source?: string;
  readonly hasReminder?: boolean;
  readonly staleOnly?: boolean;
  readonly dateFrom?: string;
  readonly dateTo?: string;
  readonly sortBy?: SortField;
  readonly sortDir?: SortDirection;
  readonly signal?: AbortSignal;
}

export async function fetchOpportunities({
  limit = 100,
  cursor = null,
  stages = [],
  groups = [],
  q = "",
  profileFocus = "",
  source = "",
  hasReminder = false,
  staleOnly = false,
  dateFrom = "",
  dateTo = "",
  sortBy = "last_activity_at",
  sortDir = "desc",
  signal,
}: OpportunityListParams = {}): Promise<OpportunityListResponse> {
  const params = new URLSearchParams();
  params.set("limit", String(limit));
  if (cursor) params.set("cursor", cursor);
  for (const stage of stages) params.append("stage", stage);
  for (const group of groups) params.append("group", group);
  if (q.trim()) params.set("q", q.trim());
  if (profileFocus) params.set("profile_focus", profileFocus);
  if (source) params.set("source", source);
  if (hasReminder) params.set("has_reminder", "true");
  if (staleOnly) params.set("stale_only", "true");
  if (dateFrom) params.set("date_from", dateFrom);
  if (dateTo) params.set("date_to", dateTo);
  params.set("sort_by", sortBy);
  params.set("sort_dir", sortDir);

  const payload = await fetchJson(`/api/opportunities?${params.toString()}`, {
    signal,
  });
  return parseOpportunityListResponse(payload);
}

export interface StageTransitionPayload {
  readonly opportunityId: string;
  readonly toStage: StageCode;
  readonly comment?: string;
  readonly rejectionReason?: string;
  readonly learnings?: string;
  readonly nextAction?: string | null;
  readonly nextActionDue?: string | null;
  readonly updateNextAction?: boolean;
}

export async function transitionOpportunityStage(
  input: StageTransitionPayload,
): Promise<OpportunitySummary> {
  const payload = await fetchJson(
    `/api/opportunities/${encodeURIComponent(input.opportunityId)}/stage`,
    {
      method: "PATCH",
      body: {
        to_stage: input.toStage,
        comment: input.comment?.trim() || null,
        rejection_reason: input.rejectionReason?.trim() || null,
        learnings: input.learnings?.trim() || null,
        next_action: input.nextAction?.trim() || null,
        next_action_due: input.nextActionDue || null,
        update_next_action: Boolean(input.updateNextAction),
      },
    },
  );
  return parseOpportunitySummaryResponse(payload);
}

export async function markStaleAsGhosted(
  opportunityIds?: readonly string[],
): Promise<MarkStaleGhostedResponse> {
  const payload = await fetchJson("/api/opportunities/mark-stale-ghosted", {
    method: "POST",
    body: {
      opportunity_ids: opportunityIds ? [...opportunityIds] : null,
    },
  });
  return parseMarkStaleGhostedResponse(payload);
}

export async function fetchReminders(
  signal?: AbortSignal,
): Promise<ReminderListResponse> {
  const payload = await fetchJson("/api/reminders", { signal });
  return parseReminderListResponse(payload);
}
