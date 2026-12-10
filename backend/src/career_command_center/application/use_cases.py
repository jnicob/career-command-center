from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, replace
from datetime import UTC, date, datetime
from enum import Enum
import re
import unicodedata

from career_command_center.application.ports import EvidenceRepository, OfferRepository
from career_command_center.domain.errors import (
    DuplicateOpportunityError,
    InvalidPaginationError,
    OpportunityNotFoundError,
)
from career_command_center.domain.evidence import EvidenceClaim
from career_command_center.domain.opportunity import (
    DEFAULT_STALE_DAYS,
    ApplicationQA,
    Contact,
    HistoryEntry,
    Opportunity,
    Salary,
    Score,
)
from career_command_center.domain.stages import (
    STAGE_CATALOG,
    Stage,
    StageDefinition,
    StageGroup,
    list_stage_definitions,
)

DEFAULT_PAGE_LIMIT = 100
MAX_PAGE_LIMIT = 500


class SortField(str, Enum):
    COMPANY = "company"
    STAGE = "stage"
    LAST_ACTIVITY = "last_activity_at"
    APPLIED_AT = "applied_at"
    NEXT_ACTION_DUE = "next_action_due"
    SCORE = "score"


class SortDirection(str, Enum):
    ASC = "asc"
    DESC = "desc"


@dataclass(frozen=True, slots=True)
class OpportunityFilters:
    stages: tuple[Stage, ...] = ()
    groups: tuple[StageGroup, ...] = ()
    q: str | None = None
    profile_focus: str | None = None
    source: str | None = None
    has_reminder: bool = False
    stale_only: bool = False
    date_from: date | None = None
    date_to: date | None = None


@dataclass(frozen=True, slots=True)
class OpportunityView:
    opportunity: Opportunity
    is_stale: bool
    days_since_activity: int


@dataclass(frozen=True, slots=True)
class OpportunityListResult:
    items: tuple[OpportunityView, ...]
    total: int
    unfiltered_total: int
    limit: int
    next_cursor: str | None
    group_counts: dict[StageGroup, int]
    stage_counts: dict[Stage, int]
    stale_count: int
    reminder_count: int
    available_focuses: tuple[str, ...]
    available_sources: tuple[str, ...]


class GetStageCatalogUseCase:
    def execute(self) -> tuple[StageDefinition, ...]:
        return list_stage_definitions()


def _normalize_search_text(value: str) -> str:
    decomposed = unicodedata.normalize("NFD", value)
    return "".join(char for char in decomposed if unicodedata.category(char) != "Mn").casefold()


def _matches_filters(view: OpportunityView, filters: OpportunityFilters) -> bool:
    opp = view.opportunity

    if filters.stages and opp.stage not in filters.stages:
        return False

    if filters.groups and opp.stage_group not in filters.groups:
        return False

    if filters.profile_focus and opp.profile_focus != filters.profile_focus:
        return False

    if filters.source and opp.source != filters.source:
        return False

    if filters.has_reminder and not (opp.next_action or opp.next_action_due):
        return False

    if filters.stale_only and not view.is_stale:
        return False

    if filters.date_from is not None or filters.date_to is not None:
        ref_date = opp.applied_at or opp.last_activity_at
        if filters.date_from is not None and ref_date < filters.date_from:
            return False
        if filters.date_to is not None and ref_date > filters.date_to:
            return False

    if filters.q:
        needle = _normalize_search_text(filters.q.strip())
        if needle:
            haystack = _normalize_search_text(
                " ".join(
                    part
                    for part in (
                        opp.company,
                        opp.role,
                        opp.company_summary,
                        opp.private_notes,
                        opp.next_action,
                        opp.location,
                    )
                    if part
                )
            )
            if needle not in haystack:
                return False

    return True


def _sort_views(
    views: list[OpportunityView],
    sort_by: SortField,
    sort_dir: SortDirection,
) -> list[OpportunityView]:
    reverse = sort_dir == SortDirection.DESC
    tie_sorted = sorted(
        views,
        key=lambda view: (view.opportunity.company.lower(), view.opportunity.id),
    )

    if sort_by == SortField.COMPANY:
        return sorted(tie_sorted, key=lambda v: v.opportunity.company.lower(), reverse=reverse)
    if sort_by == SortField.STAGE:
        return sorted(tie_sorted, key=lambda v: STAGE_CATALOG[v.opportunity.stage].order, reverse=reverse)
    if sort_by == SortField.LAST_ACTIVITY:
        return sorted(tie_sorted, key=lambda v: v.opportunity.last_activity_at, reverse=reverse)

    if sort_by == SortField.APPLIED_AT:
        present_dates = [v for v in tie_sorted if v.opportunity.applied_at is not None]
        missing_dates = [v for v in tie_sorted if v.opportunity.applied_at is None]
        present_dates.sort(
            key=lambda v: v.opportunity.applied_at or date.min,
            reverse=reverse,
        )
        return present_dates + missing_dates

    if sort_by == SortField.NEXT_ACTION_DUE:
        present_due = [v for v in tie_sorted if v.opportunity.next_action_due is not None]
        missing_due = [v for v in tie_sorted if v.opportunity.next_action_due is None]
        present_due.sort(
            key=lambda v: v.opportunity.next_action_due or date.min,
            reverse=reverse,
        )
        return present_due + missing_due

    present_scores = [
        v for v in tie_sorted if v.opportunity.score is not None and v.opportunity.score.total is not None
    ]
    missing_scores = [
        v for v in tie_sorted if v.opportunity.score is None or v.opportunity.score.total is None
    ]
    present_scores.sort(
        key=lambda v: float(v.opportunity.score.total) if (v.opportunity.score and v.opportunity.score.total is not None) else 0.0,
        reverse=reverse,
    )
    return present_scores + missing_scores


class ListOpportunitiesUseCase:
    def __init__(
        self,
        repo: OfferRepository,
        today_provider: Callable[[], date] = date.today,
        stale_after_days: int = DEFAULT_STALE_DAYS,
    ) -> None:
        self._repo = repo
        self._today_provider = today_provider
        self._stale_after_days = stale_after_days

    def execute(
        self,
        *,
        limit: int = DEFAULT_PAGE_LIMIT,
        cursor: str | None = None,
        filters: OpportunityFilters | None = None,
        sort_by: SortField = SortField.LAST_ACTIVITY,
        sort_dir: SortDirection = SortDirection.DESC,
    ) -> OpportunityListResult:
        if limit < 1 or limit > MAX_PAGE_LIMIT:
            raise InvalidPaginationError(
                f"limit must be between 1 and {MAX_PAGE_LIMIT}.",
                field="limit",
                issue="out_of_range",
            )

        offset = 0
        if cursor is not None and cursor != "":
            try:
                offset = int(cursor)
            except ValueError as exc:
                raise InvalidPaginationError(
                    "cursor must be a non-negative integer offset.",
                    field="cursor",
                    issue="invalid_format",
                ) from exc
            if offset < 0:
                raise InvalidPaginationError(
                    "cursor must be a non-negative integer offset.",
                    field="cursor",
                    issue="out_of_range",
                )

        active_filters = filters or OpportunityFilters()
        today = self._today_provider()
        opportunities = self._repo.list_all()

        group_counts: dict[StageGroup, int] = {group: 0 for group in StageGroup}
        stage_counts: dict[Stage, int] = {stage: 0 for stage in Stage}
        focuses: set[str] = set()
        sources: set[str] = set()
        stale_count = 0
        reminder_count = 0
        all_views: list[OpportunityView] = []

        for opp in opportunities:
            group_counts[opp.stage_group] += 1
            stage_counts[opp.stage] += 1
            if opp.profile_focus:
                focuses.add(opp.profile_focus)
            if opp.source:
                sources.add(opp.source)
            if opp.next_action or opp.next_action_due:
                reminder_count += 1
            days = opp.days_since_activity(today)
            stale = opp.is_stale(today, stale_after_days=self._stale_after_days)
            if stale:
                stale_count += 1
            all_views.append(
                OpportunityView(
                    opportunity=opp,
                    is_stale=stale,
                    days_since_activity=days,
                )
            )

        filtered_views = [v for v in all_views if _matches_filters(v, active_filters)]
        sorted_views = _sort_views(filtered_views, sort_by=sort_by, sort_dir=sort_dir)
        total = len(sorted_views)
        page_items = tuple(sorted_views[offset : offset + limit])
        next_offset = offset + limit
        next_cursor = str(next_offset) if next_offset < total else None

        return OpportunityListResult(
            items=page_items,
            total=total,
            unfiltered_total=len(all_views),
            limit=limit,
            next_cursor=next_cursor,
            group_counts=group_counts,
            stage_counts=stage_counts,
            stale_count=stale_count,
            reminder_count=reminder_count,
            available_focuses=tuple(sorted(focuses)),
            available_sources=tuple(sorted(sources)),
        )


@dataclass(frozen=True, slots=True)
class TransitionStageCommand:
    opportunity_id: str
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


class TransitionStageUseCase:
    def __init__(
        self,
        repo: OfferRepository,
        today_provider: Callable[[], date] = date.today,
        stale_after_days: int = DEFAULT_STALE_DAYS,
    ) -> None:
        self._repo = repo
        self._today_provider = today_provider
        self._stale_after_days = stale_after_days

    def execute(self, command: TransitionStageCommand) -> OpportunityView:
        today = self._today_provider()
        effective_date = command.changed_at or today
        if command.changed_at is None or command.changed_at == today:
            now_time = datetime.now(tz=UTC).strftime("%H:%M:%S")
            at_iso = f"{today.isoformat()}T{now_time}Z"
        else:
            at_iso = f"{command.changed_at.isoformat()}T12:00:00Z"

        def _apply(
            opportunities: list[Opportunity],
        ) -> tuple[list[Opportunity], Opportunity]:
            updated_list: list[Opportunity] = []
            target: Opportunity | None = None
            for opp in opportunities:
                if opp.id == command.opportunity_id:
                    target = opp.transition_stage(
                        to_stage=command.to_stage,
                        today=effective_date,
                        at_iso=at_iso,
                        comment=command.comment,
                        event=command.event,
                        rejection_reason=command.rejection_reason,
                        learnings=command.learnings,
                        next_action=command.next_action,
                        next_action_due=command.next_action_due,
                        update_next_action=command.update_next_action,
                        source=command.source.strip() or "manual",
                    )
                    updated_list.append(target)
                else:
                    updated_list.append(opp)
            if target is None:
                raise OpportunityNotFoundError(command.opportunity_id)
            return updated_list, target

        updated = self._repo.mutate(_apply)
        return OpportunityView(
            opportunity=updated,
            is_stale=updated.is_stale(today, stale_after_days=self._stale_after_days),
            days_since_activity=updated.days_since_activity(today),
        )


from career_command_center.application.insights import (  # noqa: E402
    CvVariantBreakdownRow,
    DataGapsSummary,
    FocusBreakdownRow,
    FollowUpPriority,
    GetPipelineInsightsUseCase,
    LearningEntry,
    PipelineInsightsResult,
    RejectionPattern,
)

__all__ = [
    "AddApplicationQACommand",
    "AddApplicationQAUseCase",
    "ApplicationQASearchItem",
    "ApplicationQASearchResult",
    "CreateOpportunityCommand",
    "CreateOpportunityUseCase",
    "CvVariantBreakdownRow",
    "DEFAULT_PAGE_LIMIT",
    "DataGapsSummary",
    "DeleteApplicationQAUseCase",
    "EvidenceListResult",
    "FocusBreakdownRow",
    "FollowUpPriority",
    "GetOpportunityUseCase",
    "GetPipelineInsightsUseCase",
    "GetStageCatalogUseCase",
    "LearningEntry",
    "ListEvidenceUseCase",
    "ListOpportunitiesUseCase",
    "ListRemindersUseCase",
    "MAX_PAGE_LIMIT",
    "MarkStaleAsGhostedUseCase",
    "OpportunityFilters",
    "OpportunityListResult",
    "OpportunityView",
    "PipelineInsightsResult",
    "RejectionPattern",
    "ReminderItem",
    "ReminderListResult",
    "SearchApplicationQAUseCase",
    "SortDirection",
    "SortField",
    "TransitionStageCommand",
    "TransitionStageUseCase",
    "UNSET",
    "UpdateOpportunityCommand",
    "UpdateOpportunityUseCase",
]


class MarkStaleAsGhostedUseCase:
    def __init__(
        self,
        repo: OfferRepository,
        today_provider: Callable[[], date] = date.today,
        stale_after_days: int = DEFAULT_STALE_DAYS,
    ) -> None:
        self._repo = repo
        self._today_provider = today_provider
        self._stale_after_days = stale_after_days

    def execute(
        self,
        *,
        opportunity_ids: tuple[str, ...] | None = None,
        apply_all: bool = False,
        comment: str | None = None,
    ) -> tuple[str, ...]:
        if not apply_all and not opportunity_ids:
            return ()

        today = self._today_provider()
        now_iso = datetime.now(tz=UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
        target_ids = None if apply_all else set(opportunity_ids or ())

        def _apply(
            opportunities: list[Opportunity],
        ) -> tuple[list[Opportunity], tuple[str, ...]]:
            updated_list: list[Opportunity] = []
            changed_ids: list[str] = []
            for opp in opportunities:
                matches_target = target_ids is None or opp.id in target_ids
                if matches_target and opp.is_stale(
                    today, stale_after_days=self._stale_after_days
                ):
                    changed_ids.append(opp.id)
                    updated_list.append(
                        opp.transition_stage(
                            to_stage=Stage.GHOSTED,
                            today=today,
                            at_iso=now_iso,
                            event="Marked as no response (30d+)",
                            comment=comment or f"No response after {opp.days_since_activity(today)} days",
                            source="manual",
                        )
                    )
                else:
                    updated_list.append(opp)
            return updated_list, tuple(changed_ids)

        return self._repo.mutate(_apply)


@dataclass(frozen=True, slots=True)
class ReminderItem:
    opportunity: Opportunity
    is_overdue: bool


@dataclass(frozen=True, slots=True)
class ReminderListResult:
    items: tuple[ReminderItem, ...]
    overdue_count: int
    total: int


class ListRemindersUseCase:
    def __init__(
        self,
        repo: OfferRepository,
        today_provider: Callable[[], date] = date.today,
    ) -> None:
        self._repo = repo
        self._today_provider = today_provider

    def execute(self) -> ReminderListResult:
        today = self._today_provider()
        items: list[ReminderItem] = []
        overdue_count = 0

        for opp in self._repo.list_all():
            if not (opp.next_action or opp.next_action_due):
                continue
            is_overdue = opp.next_action_due is not None and opp.next_action_due < today
            if is_overdue:
                overdue_count += 1
            items.append(ReminderItem(opportunity=opp, is_overdue=is_overdue))

        items.sort(
            key=lambda item: (
                item.opportunity.next_action_due is None,
                item.opportunity.next_action_due or date.max,
                item.opportunity.company.lower(),
            )
        )
        return ReminderListResult(
            items=tuple(items),
            overdue_count=overdue_count,
            total=len(items),
        )


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.strip().lower()).strip("-")
    return slug or "item"


class GetOpportunityUseCase:
    def __init__(
        self,
        repo: OfferRepository,
        today_provider: Callable[[], date] = date.today,
        stale_after_days: int = DEFAULT_STALE_DAYS,
    ) -> None:
        self._repo = repo
        self._today_provider = today_provider
        self._stale_after_days = stale_after_days

    def execute(self, opportunity_id: str) -> OpportunityView:
        today = self._today_provider()
        for opp in self._repo.list_all():
            if opp.id == opportunity_id:
                return OpportunityView(
                    opportunity=opp,
                    is_stale=opp.is_stale(today, stale_after_days=self._stale_after_days),
                    days_since_activity=opp.days_since_activity(today),
                )
        raise OpportunityNotFoundError(opportunity_id)


@dataclass(frozen=True, slots=True)
class CreateOpportunityCommand:
    company: str
    role: str
    stage: Stage = Stage.APPLIED
    profile_focus: str = ""
    cv_variant: str = ""
    location: str = ""
    work_mode: str = "remote"
    employment_type: str = "permanent"
    language: tuple[str, ...] = ("en",)
    salary_source_text: str | None = None
    official_url: str | None = None
    company_url: str | None = None
    source: str = "manual"
    applied_at: date | None = None
    company_summary: str | None = None
    next_action: str | None = None
    next_action_due: date | None = None
    private_notes: str | None = None
    score: Score | None = None
    application_qa: tuple[ApplicationQA, ...] = ()


class CreateOpportunityUseCase:
    def __init__(
        self,
        repo: OfferRepository,
        today_provider: Callable[[], date] = date.today,
        stale_after_days: int = DEFAULT_STALE_DAYS,
    ) -> None:
        self._repo = repo
        self._today_provider = today_provider
        self._stale_after_days = stale_after_days

    def execute(self, command: CreateOpportunityCommand) -> OpportunityView:
        today = self._today_provider()
        now_iso = datetime.now(tz=UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
        ref_date = command.applied_at or today
        company_slug = _slugify(command.company)
        role_slug = _slugify(command.role)
        dedupe_key = f"{company_slug}::{role_slug}::{ref_date.isoformat()}"
        canonical_identity = (company_slug, role_slug, ref_date)
        base_id = f"{ref_date.isoformat()}-{company_slug}-{role_slug}"

        salary = (
            Salary(source_text=command.salary_source_text.strip())
            if command.salary_source_text and command.salary_source_text.strip()
            else None
        )
        source_urls = (command.official_url.strip(),) if command.official_url and command.official_url.strip() else ()

        def _apply(
            opportunities: list[Opportunity],
        ) -> tuple[list[Opportunity], Opportunity]:
            existing_ids = {opp.id for opp in opportunities}
            for opp in opportunities:
                opp_ref_date = opp.applied_at or opp.last_activity_at
                opp_canonical = (_slugify(opp.company), _slugify(opp.role), opp_ref_date)
                if opp.dedupe_key == dedupe_key or opp_canonical == canonical_identity:
                    raise DuplicateOpportunityError(dedupe_key)

            candidate_id = base_id
            suffix = 2
            while candidate_id in existing_ids:
                candidate_id = f"{base_id}-{suffix}"
                suffix += 1

            normalized_score = (
                replace(command.score, scored_at=command.score.scored_at or now_iso)
                if command.score is not None
                else None
            )
            created = Opportunity(
                id=candidate_id,
                dedupe_key=dedupe_key,
                company=command.company.strip(),
                role=command.role.strip(),
                stage=command.stage,
                profile_focus=command.profile_focus.strip(),
                cv_variant=command.cv_variant.strip(),
                location=command.location.strip(),
                work_mode=command.work_mode.strip(),
                employment_type=command.employment_type.strip(),
                language=command.language,
                salary=salary,
                official_url=command.official_url.strip() if command.official_url and command.official_url.strip() else None,
                source_urls=source_urls,
                company_url=command.company_url.strip() if command.company_url and command.company_url.strip() else None,
                source=command.source.strip() or "manual",
                applied_at=command.applied_at or (today if command.stage != Stage.SAVED else None),
                last_activity_at=today,
                score=normalized_score,
                company_summary=command.company_summary.strip() if command.company_summary and command.company_summary.strip() else None,
                application_qa=command.application_qa,
                next_action=command.next_action.strip() if command.next_action and command.next_action.strip() else None,
                next_action_due=command.next_action_due,
                history=(
                    HistoryEntry(
                        at=now_iso,
                        from_stage=None,
                        to_stage=command.stage,
                        event="Opportunity created",
                        comment=None,
                        source=command.source.strip() or "manual",
                    ),
                ),
                private_notes=command.private_notes.strip() if command.private_notes and command.private_notes.strip() else None,
            )
            return [created, *opportunities], created

        created_opp = self._repo.mutate(_apply)
        return OpportunityView(
            opportunity=created_opp,
            is_stale=created_opp.is_stale(today, stale_after_days=self._stale_after_days),
            days_since_activity=created_opp.days_since_activity(today),
        )


class _UnsetType:
    pass


UNSET = _UnsetType()


@dataclass(frozen=True, slots=True)
class UpdateOpportunityCommand:
    opportunity_id: str
    official_url: str | None | _UnsetType = UNSET
    company_url: str | None | _UnsetType = UNSET
    company_summary: str | None | _UnsetType = UNSET
    private_notes: str | None | _UnsetType = UNSET
    profile_focus: str | _UnsetType = UNSET
    cv_variant: str | _UnsetType = UNSET
    location: str | _UnsetType = UNSET
    next_action: str | None | _UnsetType = UNSET
    next_action_due: date | None | _UnsetType = UNSET
    score: Score | None | _UnsetType = UNSET
    contacts: tuple[Contact, ...] | _UnsetType = UNSET
    application_qa: tuple[ApplicationQA, ...] | _UnsetType = UNSET


def _resolve_opt_str(value: str | None | _UnsetType, current: str | None) -> str | None:
    if isinstance(value, _UnsetType):
        return current
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned or None


class UpdateOpportunityUseCase:
    def __init__(
        self,
        repo: OfferRepository,
        today_provider: Callable[[], date] = date.today,
        stale_after_days: int = DEFAULT_STALE_DAYS,
    ) -> None:
        self._repo = repo
        self._today_provider = today_provider
        self._stale_after_days = stale_after_days

    def execute(self, command: UpdateOpportunityCommand) -> OpportunityView:
        today = self._today_provider()
        now_iso = datetime.now(tz=UTC).strftime("%Y-%m-%dT%H:%M:%SZ")

        def _apply(
            opportunities: list[Opportunity],
        ) -> tuple[list[Opportunity], Opportunity]:
            updated_list: list[Opportunity] = []
            target: Opportunity | None = None
            for opp in opportunities:
                if opp.id == command.opportunity_id:
                    new_official = _resolve_opt_str(command.official_url, opp.official_url)
                    new_company = _resolve_opt_str(command.company_url, opp.company_url)
                    new_summary = _resolve_opt_str(command.company_summary, opp.company_summary)
                    new_notes = _resolve_opt_str(command.private_notes, opp.private_notes)
                    new_next_action = _resolve_opt_str(command.next_action, opp.next_action)
                    source_urls = opp.source_urls
                    if new_official and new_official not in source_urls:
                        source_urls = (new_official, *source_urls)

                    target = replace(
                        opp,
                        official_url=new_official,
                        source_urls=source_urls,
                        company_url=new_company,
                        company_summary=new_summary,
                        private_notes=new_notes,
                        profile_focus=(
                            opp.profile_focus
                            if isinstance(command.profile_focus, _UnsetType)
                            else command.profile_focus.strip()
                        ),
                        cv_variant=(
                            opp.cv_variant
                            if isinstance(command.cv_variant, _UnsetType)
                            else command.cv_variant.strip()
                        ),
                        location=(
                            opp.location
                            if isinstance(command.location, _UnsetType)
                            else command.location.strip()
                        ),
                        next_action=new_next_action,
                        next_action_due=(
                            opp.next_action_due
                            if isinstance(command.next_action_due, _UnsetType)
                            else command.next_action_due
                        ),
                        score=(
                            opp.score
                            if isinstance(command.score, _UnsetType)
                            else (
                                replace(command.score, scored_at=command.score.scored_at or now_iso)
                                if command.score is not None
                                else None
                            )
                        ),
                        contacts=(
                            opp.contacts
                            if isinstance(command.contacts, _UnsetType)
                            else command.contacts
                        ),
                        application_qa=(
                            opp.application_qa
                            if isinstance(command.application_qa, _UnsetType)
                            else command.application_qa
                        ),
                    )
                    updated_list.append(target)
                else:
                    updated_list.append(opp)
            if target is None:
                raise OpportunityNotFoundError(command.opportunity_id)
            return updated_list, target

        updated_opp = self._repo.mutate(_apply)
        return OpportunityView(
            opportunity=updated_opp,
            is_stale=updated_opp.is_stale(today, stale_after_days=self._stale_after_days),
            days_since_activity=updated_opp.days_since_activity(today),
        )


@dataclass(frozen=True, slots=True)
class ApplicationQASearchItem:
    opportunity_id: str
    company: str
    role: str
    stage: Stage
    question: str
    answer: str
    tags: tuple[str, ...]
    asked_at: str | None


@dataclass(frozen=True, slots=True)
class ApplicationQASearchResult:
    items: tuple[ApplicationQASearchItem, ...]
    total: int
    available_tags: tuple[str, ...]


class SearchApplicationQAUseCase:
    def __init__(self, repo: OfferRepository) -> None:
        self._repo = repo

    def execute(
        self,
        *,
        q: str | None = None,
        tag: str | None = None,
        company: str | None = None,
    ) -> ApplicationQASearchResult:
        all_tags: set[str] = set()
        matches: list[ApplicationQASearchItem] = []
        needle = _normalize_search_text(q.strip()) if q else ""
        tag_filter = _normalize_search_text(tag.strip()) if tag else ""
        company_filter = _normalize_search_text(company.strip()) if company else ""

        for opp in self._repo.list_all():
            for qa in opp.application_qa:
                for t in qa.tags:
                    if t.strip():
                        all_tags.add(t.strip().lower())

                if tag_filter and tag_filter not in {
                    _normalize_search_text(t.strip()) for t in qa.tags
                }:
                    continue
                if company_filter and company_filter not in _normalize_search_text(opp.company):
                    continue
                if needle:
                    haystack = _normalize_search_text(
                        " ".join(
                            [opp.company, opp.role, qa.question, qa.answer, " ".join(qa.tags)]
                        )
                    )
                    if needle not in haystack:
                        continue

                matches.append(
                    ApplicationQASearchItem(
                        opportunity_id=opp.id,
                        company=opp.company,
                        role=opp.role,
                        stage=opp.stage,
                        question=qa.question,
                        answer=qa.answer,
                        tags=qa.tags,
                        asked_at=qa.asked_at,
                    )
                )

        return ApplicationQASearchResult(
            items=tuple(matches),
            total=len(matches),
            available_tags=tuple(sorted(all_tags)),
        )


@dataclass(frozen=True, slots=True)
class EvidenceListResult:
    items: tuple[EvidenceClaim, ...]
    total: int
    available_technologies: tuple[str, ...]


class ListEvidenceUseCase:
    def __init__(self, repo: EvidenceRepository) -> None:
        self._repo = repo

    def execute(
        self,
        *,
        q: str | None = None,
        tech: str | None = None,
    ) -> EvidenceListResult:
        all_techs: set[str] = set()
        matches: list[EvidenceClaim] = []
        needle = _normalize_search_text(q.strip()) if q else ""
        tech_filter = _normalize_search_text(tech.strip()) if tech else ""

        for claim in self._repo.list_claims():
            for technology in claim.technologies:
                all_techs.add(technology)

            if tech_filter and tech_filter not in {
                _normalize_search_text(t) for t in claim.technologies
            }:
                continue
            if needle:
                haystack = _normalize_search_text(
                    " ".join(
                        part
                        for part in (
                            claim.claim,
                            claim.result,
                            claim.classification,
                            claim.notes,
                            " ".join(claim.technologies),
                        )
                        if part
                    )
                )
                if needle not in haystack:
                    continue
            matches.append(claim)

        return EvidenceListResult(
            items=tuple(matches),
            total=len(matches),
            available_technologies=tuple(sorted(all_techs, key=str.lower)),
        )


@dataclass(frozen=True, slots=True)
class AddApplicationQACommand:
    opportunity_id: str
    question: str
    answer: str
    tags: tuple[str, ...] = ()
    asked_at: str | None = None


class AddApplicationQAUseCase:
    def __init__(
        self,
        repo: OfferRepository,
        today_provider: Callable[[], date] = date.today,
        stale_after_days: int = DEFAULT_STALE_DAYS,
    ) -> None:
        self._repo = repo
        self._today_provider = today_provider
        self._stale_after_days = stale_after_days

    def execute(self, command: AddApplicationQACommand) -> OpportunityView:
        today = self._today_provider()
        entry = ApplicationQA(
            question=command.question.strip(),
            answer=command.answer.strip(),
            tags=tuple(t.strip() for t in command.tags if t.strip()),
            asked_at=command.asked_at or today.isoformat(),
        )

        def _apply(
            opportunities: list[Opportunity],
        ) -> tuple[list[Opportunity], Opportunity]:
            updated_list: list[Opportunity] = []
            target: Opportunity | None = None
            for opp in opportunities:
                if opp.id == command.opportunity_id:
                    target = replace(opp, application_qa=(*opp.application_qa, entry))
                    updated_list.append(target)
                else:
                    updated_list.append(opp)
            if target is None:
                raise OpportunityNotFoundError(command.opportunity_id)
            return updated_list, target

        updated = self._repo.mutate(_apply)
        return OpportunityView(
            opportunity=updated,
            is_stale=updated.is_stale(today, stale_after_days=self._stale_after_days),
            days_since_activity=updated.days_since_activity(today),
        )


from career_command_center.application.insights import (  # noqa: E402
    CvVariantBreakdownRow,
    DataGapsSummary,
    FocusBreakdownRow,
    FollowUpPriority,
    GetPipelineInsightsUseCase,
    LearningEntry,
    PipelineInsightsResult,
    RejectionPattern,
)

__all__ = [
    "AddApplicationQACommand",
    "AddApplicationQAUseCase",
    "ApplicationQASearchItem",
    "ApplicationQASearchResult",
    "CreateOpportunityCommand",
    "CreateOpportunityUseCase",
    "CvVariantBreakdownRow",
    "DEFAULT_PAGE_LIMIT",
    "DataGapsSummary",
    "DeleteApplicationQAUseCase",
    "EvidenceListResult",
    "FocusBreakdownRow",
    "FollowUpPriority",
    "GetOpportunityUseCase",
    "GetPipelineInsightsUseCase",
    "GetStageCatalogUseCase",
    "LearningEntry",
    "ListEvidenceUseCase",
    "ListOpportunitiesUseCase",
    "ListRemindersUseCase",
    "MAX_PAGE_LIMIT",
    "MarkStaleAsGhostedUseCase",
    "OpportunityFilters",
    "OpportunityListResult",
    "OpportunityView",
    "PipelineInsightsResult",
    "RejectionPattern",
    "ReminderItem",
    "ReminderListResult",
    "SearchApplicationQAUseCase",
    "SortDirection",
    "SortField",
    "TransitionStageCommand",
    "TransitionStageUseCase",
    "UNSET",
    "UpdateOpportunityCommand",
    "UpdateOpportunityUseCase",
]


class DeleteApplicationQAUseCase:
    def __init__(
        self,
        repo: OfferRepository,
        today_provider: Callable[[], date] = date.today,
        stale_after_days: int = DEFAULT_STALE_DAYS,
    ) -> None:
        self._repo = repo
        self._today_provider = today_provider
        self._stale_after_days = stale_after_days

    def execute(self, *, opportunity_id: str, qa_index: int) -> OpportunityView:
        today = self._today_provider()

        def _apply(
            opportunities: list[Opportunity],
        ) -> tuple[list[Opportunity], Opportunity]:
            updated_list: list[Opportunity] = []
            target: Opportunity | None = None
            for opp in opportunities:
                if opp.id == opportunity_id:
                    if qa_index < 0 or qa_index >= len(opp.application_qa):
                        raise OpportunityNotFoundError(f"{opportunity_id}:qa[{qa_index}]")
                    remaining = tuple(
                        item for idx, item in enumerate(opp.application_qa) if idx != qa_index
                    )
                    target = replace(opp, application_qa=remaining)
                    updated_list.append(target)
                else:
                    updated_list.append(opp)
            if target is None:
                raise OpportunityNotFoundError(opportunity_id)
            return updated_list, target

        updated = self._repo.mutate(_apply)
        return OpportunityView(
            opportunity=updated,
            is_stale=updated.is_stale(today, stale_after_days=self._stale_after_days),
            days_since_activity=updated.days_since_activity(today),
        )


from career_command_center.application.insights import (  # noqa: E402
    CvVariantBreakdownRow,
    DataGapsSummary,
    FocusBreakdownRow,
    FollowUpPriority,
    GetPipelineInsightsUseCase,
    LearningEntry,
    PipelineInsightsResult,
    RejectionPattern,
)

__all__ = [
    "AddApplicationQACommand",
    "AddApplicationQAUseCase",
    "ApplicationQASearchItem",
    "ApplicationQASearchResult",
    "CreateOpportunityCommand",
    "CreateOpportunityUseCase",
    "CvVariantBreakdownRow",
    "DEFAULT_PAGE_LIMIT",
    "DataGapsSummary",
    "DeleteApplicationQAUseCase",
    "EvidenceListResult",
    "FocusBreakdownRow",
    "FollowUpPriority",
    "GetOpportunityUseCase",
    "GetPipelineInsightsUseCase",
    "GetStageCatalogUseCase",
    "LearningEntry",
    "ListEvidenceUseCase",
    "ListOpportunitiesUseCase",
    "ListRemindersUseCase",
    "MAX_PAGE_LIMIT",
    "MarkStaleAsGhostedUseCase",
    "OpportunityFilters",
    "OpportunityListResult",
    "OpportunityView",
    "PipelineInsightsResult",
    "RejectionPattern",
    "ReminderItem",
    "ReminderListResult",
    "SearchApplicationQAUseCase",
    "SortDirection",
    "SortField",
    "TransitionStageCommand",
    "TransitionStageUseCase",
    "UNSET",
    "UpdateOpportunityCommand",
    "UpdateOpportunityUseCase",
]
