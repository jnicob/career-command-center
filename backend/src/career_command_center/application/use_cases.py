from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, date, datetime
from enum import Enum

from career_command_center.application.ports import OfferRepository
from career_command_center.domain.errors import (
    InvalidPaginationError,
    OpportunityNotFoundError,
)
from career_command_center.domain.opportunity import DEFAULT_STALE_DAYS, Opportunity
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
        needle = filters.q.strip().lower()
        if needle:
            haystack = " ".join(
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
            ).lower()
            if needle not in haystack:
                return False

    return True


def _sort_views(
    views: list[OpportunityView],
    sort_by: SortField,
    sort_dir: SortDirection,
) -> list[OpportunityView]:
    reverse = sort_dir == SortDirection.DESC

    def primary_value(view: OpportunityView) -> object | None:
        opp = view.opportunity
        if sort_by == SortField.COMPANY:
            return opp.company.lower()
        if sort_by == SortField.STAGE:
            return STAGE_CATALOG[opp.stage].order
        if sort_by == SortField.LAST_ACTIVITY:
            return opp.last_activity_at
        if sort_by == SortField.APPLIED_AT:
            return opp.applied_at
        if sort_by == SortField.NEXT_ACTION_DUE:
            return opp.next_action_due
        if sort_by == SortField.SCORE:
            return opp.score.total if opp.score is not None else None
        return None

    present: list[tuple[object, OpportunityView]] = []
    missing: list[OpportunityView] = []
    for view in views:
        val = primary_value(view)
        if val is None:
            missing.append(view)
        else:
            present.append((val, view))

    # Stable deterministic tie-breaker before applying primary sort
    present.sort(key=lambda item: (item[1].opportunity.company.lower(), item[1].opportunity.id))
    present.sort(key=lambda item: item[0], reverse=reverse)  # type: ignore[arg-type, return-value]
    missing.sort(key=lambda view: (view.opportunity.company.lower(), view.opportunity.id))

    return [view for _, view in present] + missing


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
        now_iso = datetime.now(tz=UTC).strftime("%Y-%m-%dT%H:%M:%SZ")

        def _apply(
            opportunities: list[Opportunity],
        ) -> tuple[list[Opportunity], Opportunity]:
            updated_list: list[Opportunity] = []
            target: Opportunity | None = None
            for opp in opportunities:
                if opp.id == command.opportunity_id:
                    target = opp.transition_stage(
                        to_stage=command.to_stage,
                        today=today,
                        at_iso=now_iso,
                        comment=command.comment,
                        event=command.event,
                        rejection_reason=command.rejection_reason,
                        learnings=command.learnings,
                        next_action=command.next_action,
                        next_action_due=command.next_action_due,
                        update_next_action=command.update_next_action,
                        source="manual",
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
        comment: str | None = None,
    ) -> tuple[str, ...]:
        today = self._today_provider()
        now_iso = datetime.now(tz=UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
        target_ids = set(opportunity_ids) if opportunity_ids else None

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
