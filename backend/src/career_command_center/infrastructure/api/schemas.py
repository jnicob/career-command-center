from __future__ import annotations

from datetime import date

from pydantic import BaseModel

from career_command_center.application.use_cases import (
    OpportunityListResult,
    OpportunityView,
    ReminderItem,
    ReminderListResult,
)
from career_command_center.domain.stages import Stage, StageDefinition, StageGroup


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


class MarkStaleGhostedRequestDTO(BaseModel):
    opportunity_ids: list[str] | None = None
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
