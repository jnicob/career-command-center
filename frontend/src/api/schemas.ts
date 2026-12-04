import { z } from "zod";

export const STAGE_CODES = [
  "saved",
  "preparing",
  "applied",
  "viewed",
  "ghosted",
  "on_hold",
  "recruiter",
  "technical",
  "architecture",
  "final",
  "offer",
  "accepted",
  "rejected",
  "withdrawn",
  "closed",
] as const;

export const STAGE_GROUPS = ["pre_apply", "waiting", "active", "closed"] as const;

export const STAGE_COLORS = [
  "slate",
  "indigo",
  "blue",
  "cyan",
  "amber",
  "purple",
  "teal",
  "emerald",
  "green",
  "lime",
  "yellow",
  "rose",
  "orange",
  "zinc",
] as const;

export const STAGE_ICONS = [
  "bookmark",
  "file-edit",
  "send",
  "eye",
  "clock-alert",
  "pause-circle",
  "phone",
  "code",
  "layers",
  "award",
  "sparkles",
  "check-circle-2",
  "x-circle",
  "undo-2",
  "archive",
] as const;

export const stageCodeSchema = z.enum(STAGE_CODES);
export const stageGroupSchema = z.enum(STAGE_GROUPS);
export const stageColorSchema = z.enum(STAGE_COLORS);
export const stageIconSchema = z.enum(STAGE_ICONS);

export type StageCode = z.output<typeof stageCodeSchema>;
export type StageGroup = z.output<typeof stageGroupSchema>;
export type StageColor = z.output<typeof stageColorSchema>;
export type StageIconName = z.output<typeof stageIconSchema>;

const stageDefinitionWireSchema = z.object({
  code: stageCodeSchema,
  group: stageGroupSchema,
  label_en: z.string().min(1),
  label_es: z.string().min(1),
  icon: stageIconSchema,
  color: stageColorSchema,
  order: z.number().int().nonnegative(),
  description_en: z.string().default(""),
  description_es: z.string().default(""),
});

const stageCatalogResponseSchema = z
  .object({
    stages: z.array(stageDefinitionWireSchema),
  })
  .transform((wire) => ({
    stages: wire.stages.map((stage) => ({
      code: stage.code,
      group: stage.group,
      labelEn: stage.label_en,
      labelEs: stage.label_es,
      icon: stage.icon,
      color: stage.color,
      order: stage.order,
      descriptionEn: stage.description_en,
      descriptionEs: stage.description_es,
    })),
  }));

const salaryWireSchema = z
  .object({
    min: z.number().nullable(),
    max: z.number().nullable(),
    currency: z.string().nullable(),
    period: z.string().nullable(),
    source_text: z.string().nullable(),
  })
  .transform((wire) => ({
    min: wire.min,
    max: wire.max,
    currency: wire.currency,
    period: wire.period,
    sourceText: wire.source_text,
  }));

const scoreWireSchema = z
  .object({
    total: z.number().nullable(),
    experience: z.number().nullable(),
    stack: z.number().nullable(),
    seniority: z.number().nullable(),
    conditions: z.number().nullable(),
    strategic_interest: z.number().nullable(),
    scored_at: z.string().nullable(),
  })
  .transform((wire) => ({
    total: wire.total,
    experience: wire.experience,
    stack: wire.stack,
    seniority: wire.seniority,
    conditions: wire.conditions,
    strategicInterest: wire.strategic_interest,
    scoredAt: wire.scored_at,
  }));

const opportunitySummaryWireSchema = z
  .object({
    id: z.string().min(1),
    dedupe_key: z.string().min(1),
    company: z.string().min(1),
    role: z.string().min(1),
    stage: stageCodeSchema,
    stage_group: stageGroupSchema,
    profile_focus: z.string(),
    cv_variant: z.string(),
    location: z.string(),
    work_mode: z.string(),
    employment_type: z.string(),
    language: z.array(z.string()),
    salary: salaryWireSchema.nullable(),
    official_url: z.string().nullable(),
    source_urls: z.array(z.string()).default([]),
    company_url: z.string().nullable(),
    source: z.string(),
    applied_at: z.string().nullable(),
    last_activity_at: z.string().min(1),
    score: scoreWireSchema.nullable(),
    company_summary: z.string().nullable(),
    next_action: z.string().nullable(),
    next_action_due: z.string().nullable(),
    is_stale: z.boolean(),
    days_since_activity: z.number().int().nonnegative(),
    qa_count: z.number().int().nonnegative(),
  })
  .transform((wire) => ({
    id: wire.id,
    dedupeKey: wire.dedupe_key,
    company: wire.company,
    role: wire.role,
    stage: wire.stage,
    stageGroup: wire.stage_group,
    profileFocus: wire.profile_focus,
    cvVariant: wire.cv_variant,
    location: wire.location,
    workMode: wire.work_mode,
    employmentType: wire.employment_type,
    language: wire.language,
    salary: wire.salary,
    officialUrl: wire.official_url,
    sourceUrls: wire.source_urls,
    companyUrl: wire.company_url,
    source: wire.source,
    appliedAt: wire.applied_at,
    lastActivityAt: wire.last_activity_at,
    score: wire.score,
    companySummary: wire.company_summary,
    nextAction: wire.next_action,
    nextActionDue: wire.next_action_due,
    isStale: wire.is_stale,
    daysSinceActivity: wire.days_since_activity,
    qaCount: wire.qa_count,
  }));

const opportunityListResponseSchema = z
  .object({
    items: z.array(opportunitySummaryWireSchema),
    total: z.number().int().nonnegative(),
    unfiltered_total: z.number().int().nonnegative(),
    limit: z.number().int().positive(),
    next_cursor: z.string().nullable(),
    group_counts: z.object({
      pre_apply: z.number().int().nonnegative(),
      waiting: z.number().int().nonnegative(),
      active: z.number().int().nonnegative(),
      closed: z.number().int().nonnegative(),
    }),
    stage_counts: z.record(stageCodeSchema, z.number().int().nonnegative()),
    stale_count: z.number().int().nonnegative(),
    reminder_count: z.number().int().nonnegative(),
    available_focuses: z.array(z.string()),
    available_sources: z.array(z.string()),
  })
  .transform((wire) => ({
    items: wire.items,
    total: wire.total,
    unfilteredTotal: wire.unfiltered_total,
    limit: wire.limit,
    nextCursor: wire.next_cursor,
    groupCounts: {
      pre_apply: wire.group_counts.pre_apply,
      waiting: wire.group_counts.waiting,
      active: wire.group_counts.active,
      closed: wire.group_counts.closed,
    },
    stageCounts: wire.stage_counts,
    staleCount: wire.stale_count,
    reminderCount: wire.reminder_count,
    availableFocuses: wire.available_focuses,
    availableSources: wire.available_sources,
  }));

const reminderItemWireSchema = z
  .object({
    id: z.string().min(1),
    company: z.string().min(1),
    role: z.string().min(1),
    stage: stageCodeSchema,
    next_action: z.string().nullable(),
    next_action_due: z.string().nullable(),
    is_overdue: z.boolean(),
  })
  .transform((wire) => ({
    id: wire.id,
    company: wire.company,
    role: wire.role,
    stage: wire.stage,
    nextAction: wire.next_action,
    nextActionDue: wire.next_action_due,
    isOverdue: wire.is_overdue,
  }));

const reminderListResponseSchema = z
  .object({
    items: z.array(reminderItemWireSchema),
    overdue_count: z.number().int().nonnegative(),
    total: z.number().int().nonnegative(),
  })
  .transform((wire) => ({
    items: wire.items,
    overdueCount: wire.overdue_count,
    total: wire.total,
  }));

const markStaleGhostedResponseSchema = z
  .object({
    updated_ids: z.array(z.string()),
    updated_count: z.number().int().nonnegative(),
  })
  .transform((wire) => ({
    updatedIds: wire.updated_ids,
    updatedCount: wire.updated_count,
  }));

const contactWireSchema = z.object({
  name: z.string(),
  role: z.string().nullable(),
  email: z.string().nullable(),
  channel: z.string().nullable(),
});

const applicationQAWireSchema = z
  .object({
    question: z.string(),
    answer: z.string(),
    tags: z.array(z.string()),
    asked_at: z.string().nullable(),
  })
  .transform((wire) => ({
    question: wire.question,
    answer: wire.answer,
    tags: wire.tags,
    askedAt: wire.asked_at,
  }));

const historyEntryWireSchema = z
  .object({
    at: z.string(),
    from_stage: stageCodeSchema.nullable(),
    to_stage: stageCodeSchema,
    event: z.string(),
    comment: z.string().nullable(),
    source: z.string().nullable(),
  })
  .transform((wire) => ({
    at: wire.at,
    fromStage: wire.from_stage,
    toStage: wire.to_stage,
    event: wire.event,
    comment: wire.comment,
    source: wire.source,
  }));

const opportunityDetailWireSchema = z
  .object({
    id: z.string().min(1),
    dedupe_key: z.string().min(1),
    company: z.string().min(1),
    role: z.string().min(1),
    stage: stageCodeSchema,
    stage_group: stageGroupSchema,
    profile_focus: z.string(),
    cv_variant: z.string(),
    location: z.string(),
    work_mode: z.string(),
    employment_type: z.string(),
    language: z.array(z.string()),
    salary: salaryWireSchema.nullable(),
    official_url: z.string().nullable(),
    source_urls: z.array(z.string()).default([]),
    company_url: z.string().nullable(),
    source: z.string(),
    applied_at: z.string().nullable(),
    last_activity_at: z.string().min(1),
    score: scoreWireSchema.nullable(),
    company_summary: z.string().nullable(),
    next_action: z.string().nullable(),
    next_action_due: z.string().nullable(),
    is_stale: z.boolean(),
    days_since_activity: z.number().int().nonnegative(),
    qa_count: z.number().int().nonnegative(),
    contacts: z.array(contactWireSchema),
    application_qa: z.array(applicationQAWireSchema),
    history: z.array(historyEntryWireSchema),
    rejection_reason: z.string().nullable(),
    learnings: z.string().nullable(),
    private_notes: z.string().nullable(),
  })
  .transform((wire) => ({
    id: wire.id,
    dedupeKey: wire.dedupe_key,
    company: wire.company,
    role: wire.role,
    stage: wire.stage,
    stageGroup: wire.stage_group,
    profileFocus: wire.profile_focus,
    cvVariant: wire.cv_variant,
    location: wire.location,
    workMode: wire.work_mode,
    employmentType: wire.employment_type,
    language: wire.language,
    salary: wire.salary,
    officialUrl: wire.official_url,
    sourceUrls: wire.source_urls,
    companyUrl: wire.company_url,
    source: wire.source,
    appliedAt: wire.applied_at,
    lastActivityAt: wire.last_activity_at,
    score: wire.score,
    companySummary: wire.company_summary,
    nextAction: wire.next_action,
    nextActionDue: wire.next_action_due,
    isStale: wire.is_stale,
    daysSinceActivity: wire.days_since_activity,
    qaCount: wire.qa_count,
    contacts: wire.contacts,
    applicationQa: wire.application_qa,
    history: wire.history,
    rejectionReason: wire.rejection_reason,
    learnings: wire.learnings,
    privateNotes: wire.private_notes,
  }));

const qaSearchItemWireSchema = z
  .object({
    opportunity_id: z.string(),
    company: z.string(),
    role: z.string(),
    stage: stageCodeSchema,
    question: z.string(),
    answer: z.string(),
    tags: z.array(z.string()),
    asked_at: z.string().nullable(),
  })
  .transform((wire) => ({
    opportunityId: wire.opportunity_id,
    company: wire.company,
    role: wire.role,
    stage: wire.stage,
    question: wire.question,
    answer: wire.answer,
    tags: wire.tags,
    askedAt: wire.asked_at,
  }));

const qaSearchResponseSchema = z
  .object({
    items: z.array(qaSearchItemWireSchema),
    total: z.number().int().nonnegative(),
    available_tags: z.array(z.string()),
  })
  .transform((wire) => ({
    items: wire.items,
    total: wire.total,
    availableTags: wire.available_tags,
  }));

const starStoryWireSchema = z.object({
  situation: z.string(),
  task: z.string(),
  action: z.string(),
  result: z.string(),
});

const evidenceClaimWireSchema = z
  .object({
    id: z.string(),
    claim: z.string(),
    result: z.string().nullable(),
    technologies: z.array(z.string()),
    classification: z.string(),
    experience_id: z.string().nullable(),
    notes: z.string().nullable(),
    star_en: starStoryWireSchema.nullable().optional(),
    star_es: starStoryWireSchema.nullable().optional(),
  })
  .transform((wire) => ({
    id: wire.id,
    claim: wire.claim,
    result: wire.result,
    technologies: wire.technologies,
    classification: wire.classification,
    experienceId: wire.experience_id,
    notes: wire.notes,
    starEn: wire.star_en ?? null,
    starEs: wire.star_es ?? null,
  }));

const evidenceListResponseSchema = z
  .object({
    items: z.array(evidenceClaimWireSchema),
    total: z.number().int().nonnegative(),
    available_technologies: z.array(z.string()),
  })
  .transform((wire) => ({
    items: wire.items,
    total: wire.total,
    availableTechnologies: wire.available_technologies,
  }));

const followUpPriorityWireSchema = z
  .object({
    opportunity_id: z.string(),
    company: z.string(),
    role: z.string(),
    stage: stageCodeSchema,
    reason_code: z.string(),
    days_since_activity: z.number().int().nonnegative(),
    next_action: z.string().nullable(),
    next_action_due: z.string().nullable(),
  })
  .transform((wire) => ({
    opportunityId: wire.opportunity_id,
    company: wire.company,
    role: wire.role,
    stage: wire.stage,
    reasonCode: wire.reason_code,
    daysSinceActivity: wire.days_since_activity,
    nextAction: wire.next_action,
    nextActionDue: wire.next_action_due,
  }));

const pipelineInsightsResponseSchema = z
  .object({
    follow_up_priorities: z.array(followUpPriorityWireSchema),
    rejection_patterns: z.array(
      z.object({
        reason: z.string(),
        count: z.number().int().nonnegative(),
      }),
    ),
    recent_learnings: z.array(
      z
        .object({
          opportunity_id: z.string(),
          company: z.string(),
          stage: stageCodeSchema,
          learning: z.string(),
        })
        .transform((w) => ({
          opportunityId: w.opportunity_id,
          company: w.company,
          stage: w.stage,
          learning: w.learning,
        })),
    ),
    focus_breakdown: z.array(
      z
        .object({
          focus: z.string(),
          total: z.number().int().nonnegative(),
          active: z.number().int().nonnegative(),
          interviews_reached: z.number().int().nonnegative(),
          closed: z.number().int().nonnegative(),
          response_rate_pct: z.number().int().nonnegative(),
        })
        .transform((w) => ({
          focus: w.focus,
          total: w.total,
          active: w.active,
          interviewsReached: w.interviews_reached,
          closed: w.closed,
          responseRatePct: w.response_rate_pct,
        })),
    ),
    cv_variant_breakdown: z.array(
      z
        .object({
          cv_variant: z.string(),
          total: z.number().int().nonnegative(),
          interviews_reached: z.number().int().nonnegative(),
          response_rate_pct: z.number().int().nonnegative(),
        })
        .transform((w) => ({
          cvVariant: w.cv_variant,
          total: w.total,
          interviewsReached: w.interviews_reached,
          responseRatePct: w.response_rate_pct,
        })),
    ),
    data_gaps: z
      .object({
        missing_url_active_or_saved: z.number().int().nonnegative(),
        missing_url_ids: z.array(z.string()),
        active_missing_next_action: z.number().int().nonnegative(),
        total_qa_entries: z.number().int().nonnegative(),
      })
      .transform((w) => ({
        missingUrlActiveOrSaved: w.missing_url_active_or_saved,
        missingUrlIds: w.missing_url_ids,
        activeMissingNextAction: w.active_missing_next_action,
        totalQaEntries: w.total_qa_entries,
      })),
  })
  .transform((wire) => ({
    followUpPriorities: wire.follow_up_priorities,
    rejectionPatterns: wire.rejection_patterns,
    recentLearnings: wire.recent_learnings,
    focusBreakdown: wire.focus_breakdown,
    cvVariantBreakdown: wire.cv_variant_breakdown,
    dataGaps: wire.data_gaps,
  }));

const apiErrorPayloadSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z
      .array(
        z.object({
          field: z.string(),
          issue: z.string(),
        }),
      )
      .optional(),
  }),
});

export type StageCatalogResponse = z.output<typeof stageCatalogResponseSchema>;
export type StageDefinition = StageCatalogResponse["stages"][number];
export type OpportunitySummary = z.output<typeof opportunitySummaryWireSchema>;
export type OpportunityDetail = z.output<typeof opportunityDetailWireSchema>;
export type ApplicationQAEntry = z.output<typeof applicationQAWireSchema>;
export type OpportunityListResponse = z.output<typeof opportunityListResponseSchema>;
export type QASearchResponse = z.output<typeof qaSearchResponseSchema>;
export type EvidenceListResponse = z.output<typeof evidenceListResponseSchema>;
export type PipelineInsightsResponse = z.output<typeof pipelineInsightsResponseSchema>;
export type ReminderItem = z.output<typeof reminderItemWireSchema>;
export type ReminderListResponse = z.output<typeof reminderListResponseSchema>;
export type MarkStaleGhostedResponse = z.output<typeof markStaleGhostedResponseSchema>;

export class ApiValidationError extends Error {
  readonly issues: readonly string[];

  constructor(message: string, issues: readonly string[]) {
    super(message);
    this.name = "ApiValidationError";
    this.issues = issues;
  }
}

export class ApiHttpError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiHttpError";
    this.status = status;
    this.code = code;
  }
}

export function parseStageCatalogResponse(payload: unknown): StageCatalogResponse {
  const result = stageCatalogResponseSchema.safeParse(payload);
  if (!result.success) {
    const issues = result.error.issues.map(
      (issue) => `${issue.path.join(".") || "root"}: ${issue.message}`,
    );
    throw new ApiValidationError("Invalid stage catalog response from API.", issues);
  }
  return result.data;
}

export function parseOpportunityListResponse(payload: unknown): OpportunityListResponse {
  const result = opportunityListResponseSchema.safeParse(payload);
  if (!result.success) {
    const issues = result.error.issues.map(
      (issue) => `${issue.path.join(".") || "root"}: ${issue.message}`,
    );
    throw new ApiValidationError("Invalid opportunities response from API.", issues);
  }
  return result.data;
}

export function parseOpportunitySummaryResponse(payload: unknown): OpportunitySummary {
  const result = opportunitySummaryWireSchema.safeParse(payload);
  if (!result.success) {
    const issues = result.error.issues.map(
      (issue) => `${issue.path.join(".") || "root"}: ${issue.message}`,
    );
    throw new ApiValidationError("Invalid opportunity response from API.", issues);
  }
  return result.data;
}

export function parseReminderListResponse(payload: unknown): ReminderListResponse {
  const result = reminderListResponseSchema.safeParse(payload);
  if (!result.success) {
    const issues = result.error.issues.map(
      (issue) => `${issue.path.join(".") || "root"}: ${issue.message}`,
    );
    throw new ApiValidationError("Invalid reminders response from API.", issues);
  }
  return result.data;
}

export function parseMarkStaleGhostedResponse(payload: unknown): MarkStaleGhostedResponse {
  const result = markStaleGhostedResponseSchema.safeParse(payload);
  if (!result.success) {
    const issues = result.error.issues.map(
      (issue) => `${issue.path.join(".") || "root"}: ${issue.message}`,
    );
    throw new ApiValidationError("Invalid ghosted update response from API.", issues);
  }
  return result.data;
}

export function parseOpportunityDetailResponse(payload: unknown): OpportunityDetail {
  const result = opportunityDetailWireSchema.safeParse(payload);
  if (!result.success) {
    const issues = result.error.issues.map(
      (issue) => `${issue.path.join(".") || "root"}: ${issue.message}`,
    );
    throw new ApiValidationError("Invalid opportunity detail response from API.", issues);
  }
  return result.data;
}

export function parseQASearchResponse(payload: unknown): QASearchResponse {
  const result = qaSearchResponseSchema.safeParse(payload);
  if (!result.success) {
    const issues = result.error.issues.map(
      (issue) => `${issue.path.join(".") || "root"}: ${issue.message}`,
    );
    throw new ApiValidationError("Invalid Q&A search response from API.", issues);
  }
  return result.data;
}

export function parseEvidenceListResponse(payload: unknown): EvidenceListResponse {
  const result = evidenceListResponseSchema.safeParse(payload);
  if (!result.success) {
    const issues = result.error.issues.map(
      (issue) => `${issue.path.join(".") || "root"}: ${issue.message}`,
    );
    throw new ApiValidationError("Invalid evidence response from API.", issues);
  }
  return result.data;
}

export function parsePipelineInsightsResponse(
  payload: unknown,
): PipelineInsightsResponse {
  const result = pipelineInsightsResponseSchema.safeParse(payload);
  if (!result.success) {
    const issues = result.error.issues.map(
      (issue) => `${issue.path.join(".") || "root"}: ${issue.message}`,
    );
    throw new ApiValidationError("Invalid insights response from API.", issues);
  }
  return result.data;
}

export function parseApiErrorPayload(
  status: number,
  payload: unknown,
): ApiHttpError {
  const parsed = apiErrorPayloadSchema.safeParse(payload);
  if (parsed.success) {
    return new ApiHttpError(status, parsed.data.error.code, parsed.data.error.message);
  }
  return new ApiHttpError(status, "http_error", `API request failed with status ${status}.`);
}
