from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import date

from career_command_center.application.ports import OfferRepository
from career_command_center.domain.errors import InvalidPaginationError
from career_command_center.domain.opportunity import DEFAULT_STALE_DAYS, Opportunity
from career_command_center.domain.stages import (
    Stage,
    StageDefinition,
    StageGroup,
    list_stage_definitions,
)

DEFAULT_PAGE_LIMIT = 100
MAX_PAGE_LIMIT = 500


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
        total = len(filtered_views)
        page_items = tuple(filtered_views[offset : offset + limit])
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
