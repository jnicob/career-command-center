import {
  type ApplicationQAEntry,
  type EvidenceListResponse,
  type MarkStaleGhostedResponse,
  type OpportunityDetail,
  type OpportunityListResponse,
  type OpportunitySummary,
  type PipelineInsightsResponse,
  type QASearchResponse,
  type ReminderListResponse,
  type StageCatalogResponse,
  type StageCode,
  type StageGroup,
  parseApiErrorPayload,
  parseEvidenceListResponse,
  parseMarkStaleGhostedResponse,
  parseOpportunityDetailResponse,
  parseOpportunityListResponse,
  parseOpportunitySummaryResponse,
  parsePipelineInsightsResponse,
  parseQASearchResponse,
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
  readonly changedAt?: string | null;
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
        changed_at: input.changedAt || null,
      },
    },
  );
  return parseOpportunitySummaryResponse(payload);
}

export async function markStaleAsGhosted(
  options: { opportunityIds?: readonly string[]; applyAll?: boolean },
): Promise<MarkStaleGhostedResponse> {
  const payload = await fetchJson("/api/opportunities/mark-stale-ghosted", {
    method: "POST",
    body: {
      opportunity_ids: options.opportunityIds ? [...options.opportunityIds] : null,
      apply_all: Boolean(options.applyAll),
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

export async function fetchOpportunityDetail(
  opportunityId: string,
  signal?: AbortSignal,
): Promise<OpportunityDetail> {
  const payload = await fetchJson(
    `/api/opportunities/${encodeURIComponent(opportunityId)}`,
    { signal },
  );
  return parseOpportunityDetailResponse(payload);
}

export interface CreateOpportunityPayload {
  readonly company: string;
  readonly role: string;
  readonly stage: StageCode;
  readonly profileFocus?: string;
  readonly cvVariant?: string;
  readonly location?: string;
  readonly salarySourceText?: string;
  readonly officialUrl?: string;
  readonly companyUrl?: string;
  readonly appliedAt?: string;
  readonly companySummary?: string;
  readonly privateNotes?: string;
  readonly applicationQa?: readonly {
    question: string;
    answer: string;
    tags: readonly string[];
  }[];
}

export async function createOpportunity(
  input: CreateOpportunityPayload,
): Promise<OpportunityDetail> {
  const payload = await fetchJson("/api/opportunities", {
    method: "POST",
    body: {
      company: input.company.trim(),
      role: input.role.trim(),
      stage: input.stage,
      profile_focus: input.profileFocus?.trim() ?? "",
      cv_variant: input.cvVariant?.trim() ?? "",
      location: input.location?.trim() ?? "",
      salary_source_text: input.salarySourceText?.trim() || null,
      official_url: input.officialUrl?.trim() || null,
      company_url: input.companyUrl?.trim() || null,
      applied_at: input.appliedAt || null,
      company_summary: input.companySummary?.trim() || null,
      private_notes: input.privateNotes?.trim() || null,
      application_qa: (input.applicationQa ?? []).map((qa) => ({
        question: qa.question.trim(),
        answer: qa.answer.trim(),
        tags: [...qa.tags],
      })),
    },
  });
  return parseOpportunityDetailResponse(payload);
}

export interface UpdateOpportunityPayload {
  readonly opportunityId: string;
  readonly officialUrl?: string | null;
  readonly companyUrl?: string | null;
  readonly companySummary?: string | null;
  readonly privateNotes?: string | null;
  readonly profileFocus?: string;
  readonly cvVariant?: string;
  readonly location?: string;
  readonly applicationQa?: readonly ApplicationQAEntry[];
}

export async function updateOpportunity(
  input: UpdateOpportunityPayload,
): Promise<OpportunityDetail> {
  const body: Record<string, unknown> = {};
  if (input.officialUrl !== undefined) body.official_url = input.officialUrl;
  if (input.companyUrl !== undefined) body.company_url = input.companyUrl;
  if (input.companySummary !== undefined) body.company_summary = input.companySummary;
  if (input.privateNotes !== undefined) body.private_notes = input.privateNotes;
  if (input.profileFocus !== undefined) body.profile_focus = input.profileFocus;
  if (input.cvVariant !== undefined) body.cv_variant = input.cvVariant;
  if (input.location !== undefined) body.location = input.location;
  if (input.applicationQa !== undefined) {
    body.application_qa = input.applicationQa.map((qa) => ({
      question: qa.question,
      answer: qa.answer,
      tags: [...qa.tags],
      asked_at: qa.askedAt,
    }));
  }
  const payload = await fetchJson(
    `/api/opportunities/${encodeURIComponent(input.opportunityId)}`,
    { method: "PATCH", body },
  );
  return parseOpportunityDetailResponse(payload);
}

export interface AddOpportunityQAPayload {
  readonly opportunityId: string;
  readonly question: string;
  readonly answer: string;
  readonly tags: readonly string[];
  readonly askedAt: string;
}

export async function addOpportunityQA(
  input: AddOpportunityQAPayload,
): Promise<OpportunityDetail> {
  const payload = await fetchJson(
    `/api/opportunities/${encodeURIComponent(input.opportunityId)}/qa`,
    {
      method: "POST",
      body: {
        question: input.question.trim(),
        answer: input.answer.trim(),
        tags: [...input.tags],
        asked_at: input.askedAt,
      },
    },
  );
  return parseOpportunityDetailResponse(payload);
}

export async function deleteOpportunityQA(
  opportunityId: string,
  qaIndex: number,
): Promise<OpportunityDetail> {
  const payload = await fetchJson(
    `/api/opportunities/${encodeURIComponent(opportunityId)}/qa/${qaIndex}`,
    { method: "DELETE" },
  );
  return parseOpportunityDetailResponse(payload);
}

export async function fetchQABank(
  params: { q?: string; tag?: string; company?: string; signal?: AbortSignal } = {},
): Promise<QASearchResponse> {
  const search = new URLSearchParams();
  if (params.q?.trim()) search.set("q", params.q.trim());
  if (params.tag?.trim()) search.set("tag", params.tag.trim());
  if (params.company?.trim()) search.set("company", params.company.trim());
  const suffix = search.toString() ? `?${search.toString()}` : "";
  const payload = await fetchJson(`/api/qa${suffix}`, { signal: params.signal });
  return parseQASearchResponse(payload);
}

export async function fetchEvidence(
  params: { q?: string; tech?: string; signal?: AbortSignal } = {},
): Promise<EvidenceListResponse> {
  const search = new URLSearchParams();
  if (params.q?.trim()) search.set("q", params.q.trim());
  if (params.tech?.trim()) search.set("tech", params.tech.trim());
  const suffix = search.toString() ? `?${search.toString()}` : "";
  const payload = await fetchJson(`/api/evidence${suffix}`, { signal: params.signal });
  return parseEvidenceListResponse(payload);
}

export async function fetchPipelineInsights(
  signal?: AbortSignal,
): Promise<PipelineInsightsResponse> {
  const payload = await fetchJson("/api/insights", { signal });
  return parsePipelineInsightsResponse(payload);
}
