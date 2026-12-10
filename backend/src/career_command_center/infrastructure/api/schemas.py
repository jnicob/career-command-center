from __future__ import annotations

from datetime import date
from urllib.parse import urlparse

from pydantic import BaseModel, Field, field_validator

from career_command_center.application.insights import PipelineInsightsResult
from career_command_center.application.use_cases import (
    ApplicationQASearchItem,
    ApplicationQASearchResult,
    EvidenceListResult,
    OpportunityListResult,
    OpportunityView,
    ReminderItem,
    ReminderListResult,
)
from career_command_center.domain.evidence import EvidenceClaim, StarStory
from career_command_center.domain.stages import Stage, StageDefinition, StageGroup


def _validate_non_blank(value: str) -> str:
    stripped = value.strip()
    if not stripped:
        raise ValueError("must not be empty or whitespace")
    return stripped


def _validate_optional_http_url(value: str | None) -> str | None:
    if value is None:
        return None
    stripped = value.strip()
    if not stripped:
        return None
    parsed = urlparse(stripped)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise ValueError("URL must use http:// or https:// with a valid host")
    return stripped


class ErrorDetailDTO(BaseModel):
    field: str
    issue: str


class ErrorBodyDTO(BaseModel):
    code: str
    message: str
    details: list[ErrorDetailDTO]


class ErrorResponseDTO(BaseModel):
    error: ErrorBodyDTO


class HealthResponseDTO(BaseModel):
    status: str
    storage: str


class StageDefinitionDTO(BaseModel):
    code: Stage
    group: StageGroup
    label_en: str
    label_es: str
    icon: str
    color: str
    order: int
    description_en: str
    description_es: str

    @classmethod
    def from_domain(cls, definition: StageDefinition) -> StageDefinitionDTO:
        return cls(
            code=definition.code,
            group=definition.group,
            label_en=definition.label_en,
            label_es=definition.label_es,
            icon=definition.icon,
            color=definition.color,
            order=definition.order,
            description_en=definition.description_en,
            description_es=definition.description_es,
        )


class StageCatalogResponseDTO(BaseModel):
    stages: list[StageDefinitionDTO]


class SalaryDTO(BaseModel):
    min: int | float | None
    max: int | float | None
    currency: str | None
    period: str | None
    source_text: str | None


class ScoreDTO(BaseModel):
    total: int | float | None
    experience: int | float | None
    stack: int | float | None
    seniority: int | float | None
    conditions: int | float | None
    strategic_interest: int | float | None
    scored_at: str | None


class ScoreInputDTO(BaseModel):
    total: int | float | None = Field(default=None, ge=0, le=100)
    experience: int | float | None = Field(default=None, ge=0, le=100)
    stack: int | float | None = Field(default=None, ge=0, le=100)
    seniority: int | float | None = Field(default=None, ge=0, le=100)
    conditions: int | float | None = Field(default=None, ge=0, le=100)
    strategic_interest: int | float | None = Field(default=None, ge=0, le=100)
    scored_at: str | None = None


class OpportunitySummaryDTO(BaseModel):
    id: str
    dedupe_key: str
    company: str
    role: str
    stage: Stage
    stage_group: StageGroup
    profile_focus: str
    cv_variant: str
    location: str
    work_mode: str
    employment_type: str
    language: list[str]
    salary: SalaryDTO | None
    official_url: str | None
    source_urls: list[str]
    company_url: str | None
    source: str
    applied_at: date | None
    last_activity_at: date
    score: ScoreDTO | None
    company_summary: str | None
    next_action: str | None
    next_action_due: date | None
    is_stale: bool
    days_since_activity: int
    qa_count: int

    @classmethod
    def from_view(cls, view: OpportunityView) -> OpportunitySummaryDTO:
        opp = view.opportunity
        return cls(
            id=opp.id,
            dedupe_key=opp.dedupe_key,
            company=opp.company,
            role=opp.role,
            stage=opp.stage,
            stage_group=opp.stage_group,
            profile_focus=opp.profile_focus,
            cv_variant=opp.cv_variant,
            location=opp.location,
            work_mode=opp.work_mode,
            employment_type=opp.employment_type,
            language=list(opp.language),
            salary=(
                SalaryDTO(
                    min=opp.salary.min,
                    max=opp.salary.max,
                    currency=opp.salary.currency,
                    period=opp.salary.period,
                    source_text=opp.salary.source_text,
                )
                if opp.salary is not None
                else None
            ),
            official_url=opp.official_url,
            source_urls=list(opp.source_urls),
            company_url=opp.company_url,
            source=opp.source,
            applied_at=opp.applied_at,
            last_activity_at=opp.last_activity_at,
            score=(
                ScoreDTO(
                    total=opp.score.total,
                    experience=opp.score.experience,
                    stack=opp.score.stack,
                    seniority=opp.score.seniority,
                    conditions=opp.score.conditions,
                    strategic_interest=opp.score.strategic_interest,
                    scored_at=opp.score.scored_at,
                )
                if opp.score is not None
                else None
            ),
            company_summary=opp.company_summary,
            next_action=opp.next_action,
            next_action_due=opp.next_action_due,
            is_stale=view.is_stale,
            days_since_activity=view.days_since_activity,
            qa_count=len(opp.application_qa),
        )


class OpportunityListResponseDTO(BaseModel):
    items: list[OpportunitySummaryDTO]
    total: int
    unfiltered_total: int
    limit: int
    next_cursor: str | None
    group_counts: dict[str, int]
    stage_counts: dict[str, int]
    stale_count: int
    reminder_count: int
    available_focuses: list[str]
    available_sources: list[str]

    @classmethod
    def from_result(cls, result: OpportunityListResult) -> OpportunityListResponseDTO:
        return cls(
            items=[OpportunitySummaryDTO.from_view(item) for item in result.items],
            total=result.total,
            unfiltered_total=result.unfiltered_total,
            limit=result.limit,
            next_cursor=result.next_cursor,
            group_counts={group.value: count for group, count in result.group_counts.items()},
            stage_counts={stage.value: count for stage, count in result.stage_counts.items()},
            stale_count=result.stale_count,
            reminder_count=result.reminder_count,
            available_focuses=list(result.available_focuses),
            available_sources=list(result.available_sources),
        )


class StageTransitionRequestDTO(BaseModel):
    to_stage: Stage
    comment: str | None = None
    event: str | None = None
    rejection_reason: str | None = None
    learnings: str | None = None
    next_action: str | None = None
    next_action_due: date | None = None
    update_next_action: bool = False
    changed_at: date | None = None
    source: str = "manual"

    @field_validator("source")
    @classmethod
    def validate_source(cls, value: str) -> str:
        return _validate_non_blank(value)


class MarkStaleGhostedRequestDTO(BaseModel):
    opportunity_ids: list[str] | None = None
    apply_all: bool = False
    comment: str | None = None


class MarkStaleGhostedResponseDTO(BaseModel):
    updated_ids: list[str]
    updated_count: int


class ReminderItemDTO(BaseModel):
    id: str
    company: str
    role: str
    stage: Stage
    next_action: str | None
    next_action_due: date | None
    is_overdue: bool

    @classmethod
    def from_item(cls, item: ReminderItem) -> ReminderItemDTO:
        return cls(
            id=item.opportunity.id,
            company=item.opportunity.company,
            role=item.opportunity.role,
            stage=item.opportunity.stage,
            next_action=item.opportunity.next_action,
            next_action_due=item.opportunity.next_action_due,
            is_overdue=item.is_overdue,
        )


class ReminderListResponseDTO(BaseModel):
    items: list[ReminderItemDTO]
    overdue_count: int
    total: int

    @classmethod
    def from_result(cls, result: ReminderListResult) -> ReminderListResponseDTO:
        return cls(
            items=[ReminderItemDTO.from_item(item) for item in result.items],
            overdue_count=result.overdue_count,
            total=result.total,
        )


class ContactDTO(BaseModel):
    name: str
    role: str | None = None
    email: str | None = None
    channel: str | None = None


class ApplicationQADTO(BaseModel):
    question: str = Field(min_length=1)
    answer: str = Field(min_length=1)
    tags: list[str] = Field(default_factory=list)
    asked_at: str | None = None

    @field_validator("question", "answer")
    @classmethod
    def validate_text(cls, value: str) -> str:
        return _validate_non_blank(value)


class HistoryEntryDTO(BaseModel):
    at: str
    from_stage: Stage | None
    to_stage: Stage
    event: str
    comment: str | None
    source: str | None


class OpportunityDetailDTO(OpportunitySummaryDTO):
    contacts: list[ContactDTO]
    application_qa: list[ApplicationQADTO]
    history: list[HistoryEntryDTO]
    rejection_reason: str | None
    learnings: str | None
    private_notes: str | None

    @classmethod
    def from_detail_view(cls, view: OpportunityView) -> OpportunityDetailDTO:
        base = OpportunitySummaryDTO.from_view(view)
        opp = view.opportunity
        return cls(
            **base.model_dump(),
            contacts=[
                ContactDTO(name=c.name, role=c.role, email=c.email, channel=c.channel)
                for c in opp.contacts
            ],
            application_qa=[
                ApplicationQADTO(
                    question=qa.question,
                    answer=qa.answer,
                    tags=list(qa.tags),
                    asked_at=qa.asked_at,
                )
                for qa in opp.application_qa
            ],
            history=[
                HistoryEntryDTO(
                    at=h.at,
                    from_stage=h.from_stage,
                    to_stage=h.to_stage,
                    event=h.event,
                    comment=h.comment,
                    source=h.source,
                )
                for h in opp.history
            ],
            rejection_reason=opp.rejection_reason,
            learnings=opp.learnings,
            private_notes=opp.private_notes,
        )


class CreateOpportunityRequestDTO(BaseModel):
    company: str = Field(min_length=1)
    role: str = Field(min_length=1)
    stage: Stage = Stage.APPLIED
    profile_focus: str = ""
    cv_variant: str = ""
    location: str = ""
    work_mode: str = "remote"
    employment_type: str = "permanent"
    language: list[str] = Field(default_factory=lambda: ["en"])
    salary_source_text: str | None = None
    official_url: str | None = None
    company_url: str | None = None
    source: str = "manual"
    applied_at: date | None = None
    company_summary: str | None = None
    next_action: str | None = None
    next_action_due: date | None = None
    private_notes: str | None = None
    score: ScoreInputDTO | None = None
    application_qa: list[ApplicationQADTO] = Field(default_factory=list)

    @field_validator("company", "role")
    @classmethod
    def validate_required_text(cls, value: str) -> str:
        return _validate_non_blank(value)

    @field_validator("official_url", "company_url")
    @classmethod
    def validate_urls(cls, value: str | None) -> str | None:
        return _validate_optional_http_url(value)


class UpdateOpportunityRequestDTO(BaseModel):
    official_url: str | None = None
    company_url: str | None = None
    company_summary: str | None = None
    private_notes: str | None = None
    profile_focus: str | None = None
    cv_variant: str | None = None
    location: str | None = None
    next_action: str | None = None
    next_action_due: date | None = None
    score: ScoreInputDTO | None = None
    contacts: list[ContactDTO] | None = None
    application_qa: list[ApplicationQADTO] | None = None

    @field_validator("official_url", "company_url")
    @classmethod
    def validate_urls(cls, value: str | None) -> str | None:
        return _validate_optional_http_url(value)


class ApplicationQASearchItemDTO(BaseModel):
    opportunity_id: str
    company: str
    role: str
    stage: Stage
    question: str
    answer: str
    tags: list[str]
    asked_at: str | None

    @classmethod
    def from_item(cls, item: ApplicationQASearchItem) -> ApplicationQASearchItemDTO:
        return cls(
            opportunity_id=item.opportunity_id,
            company=item.company,
            role=item.role,
            stage=item.stage,
            question=item.question,
            answer=item.answer,
            tags=list(item.tags),
            asked_at=item.asked_at,
        )


class ApplicationQASearchResponseDTO(BaseModel):
    items: list[ApplicationQASearchItemDTO]
    total: int
    available_tags: list[str]

    @classmethod
    def from_result(cls, result: ApplicationQASearchResult) -> ApplicationQASearchResponseDTO:
        return cls(
            items=[ApplicationQASearchItemDTO.from_item(i) for i in result.items],
            total=result.total,
            available_tags=list(result.available_tags),
        )


class StarStoryDTO(BaseModel):
    situation: str
    task: str
    action: str
    result: str

    @classmethod
    def from_domain(cls, story: StarStory) -> StarStoryDTO:
        return cls(
            situation=story.situation,
            task=story.task,
            action=story.action,
            result=story.result,
        )


class EvidenceClaimDTO(BaseModel):
    id: str
    claim: str
    result: str | None
    technologies: list[str]
    classification: str
    experience_id: str | None
    notes: str | None
    star_en: StarStoryDTO | None = None
    star_es: StarStoryDTO | None = None

    @classmethod
    def from_domain(cls, item: EvidenceClaim) -> EvidenceClaimDTO:
        return cls(
            id=item.id,
            claim=item.claim,
            result=item.result,
            technologies=list(item.technologies),
            classification=item.classification,
            experience_id=item.experience_id,
            notes=item.notes,
            star_en=StarStoryDTO.from_domain(item.star_en) if item.star_en else None,
            star_es=StarStoryDTO.from_domain(item.star_es) if item.star_es else None,
        )


class EvidenceListResponseDTO(BaseModel):
    items: list[EvidenceClaimDTO]
    total: int
    available_technologies: list[str]

    @classmethod
    def from_result(cls, result: EvidenceListResult) -> EvidenceListResponseDTO:
        return cls(
            items=[EvidenceClaimDTO.from_domain(i) for i in result.items],
            total=result.total,
            available_technologies=list(result.available_technologies),
        )


class FollowUpPriorityDTO(BaseModel):
    opportunity_id: str
    company: str
    role: str
    stage: Stage
    reason_code: str
    days_since_activity: int
    next_action: str | None
    next_action_due: date | None


class RejectionPatternDTO(BaseModel):
    reason: str
    count: int


class LearningEntryDTO(BaseModel):
    opportunity_id: str
    company: str
    stage: Stage
    learning: str


class FocusBreakdownRowDTO(BaseModel):
    focus: str
    total: int
    active: int
    interviews_reached: int
    closed: int
    response_rate_pct: int


class CvVariantBreakdownRowDTO(BaseModel):
    cv_variant: str
    total: int
    interviews_reached: int
    response_rate_pct: int


class DataGapsSummaryDTO(BaseModel):
    missing_url_active_or_saved: int
    missing_url_ids: list[str]
    active_missing_next_action: int
    total_qa_entries: int


class PipelineInsightsResponseDTO(BaseModel):
    follow_up_priorities: list[FollowUpPriorityDTO]
    rejection_patterns: list[RejectionPatternDTO]
    recent_learnings: list[LearningEntryDTO]
    focus_breakdown: list[FocusBreakdownRowDTO]
    cv_variant_breakdown: list[CvVariantBreakdownRowDTO]
    data_gaps: DataGapsSummaryDTO

    @classmethod
    def from_result(cls, result: PipelineInsightsResult) -> PipelineInsightsResponseDTO:
        return cls(
            follow_up_priorities=[
                FollowUpPriorityDTO(
                    opportunity_id=p.opportunity_id,
                    company=p.company,
                    role=p.role,
                    stage=p.stage,
                    reason_code=p.reason_code,
                    days_since_activity=p.days_since_activity,
                    next_action=p.next_action,
                    next_action_due=p.next_action_due,
                )
                for p in result.follow_up_priorities
            ],
            rejection_patterns=[
                RejectionPatternDTO(reason=r.reason, count=r.count)
                for r in result.rejection_patterns
            ],
            recent_learnings=[
                LearningEntryDTO(
                    opportunity_id=e.opportunity_id,
                    company=e.company,
                    stage=e.stage,
                    learning=e.learning,
                )
                for e in result.recent_learnings
            ],
            focus_breakdown=[
                FocusBreakdownRowDTO(
                    focus=row.focus,
                    total=row.total,
                    active=row.active,
                    interviews_reached=row.interviews_reached,
                    closed=row.closed,
                    response_rate_pct=row.response_rate_pct,
                )
                for row in result.focus_breakdown
            ],
            cv_variant_breakdown=[
                CvVariantBreakdownRowDTO(
                    cv_variant=row.cv_variant,
                    total=row.total,
                    interviews_reached=row.interviews_reached,
                    response_rate_pct=row.response_rate_pct,
                )
                for row in result.cv_variant_breakdown
            ],
            data_gaps=DataGapsSummaryDTO(
                missing_url_active_or_saved=result.data_gaps.missing_url_active_or_saved,
                missing_url_ids=list(result.data_gaps.missing_url_ids),
                active_missing_next_action=result.data_gaps.active_missing_next_action,
                total_qa_entries=result.data_gaps.total_qa_entries,
            ),
        )
