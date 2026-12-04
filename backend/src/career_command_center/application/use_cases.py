from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import date

from career_command_center.application.ports import OfferRepository
from career_command_center.domain.errors import InvalidPaginationError
from career_command_center.domain.opportunity import DEFAULT_STALE_DAYS, Opportunity
from career_command_center.domain.stages import (
    StageDefinition,
    StageGroup,
    list_stage_definitions,
)

DEFAULT_PAGE_LIMIT = 100
MAX_PAGE_LIMIT = 500


@dataclass(frozen=True, slots=True)
class OpportunityView:
    opportunity: Opportunity
    is_stale: bool
    days_since_activity: int


@dataclass(frozen=True, slots=True)
class OpportunityListResult:
    items: tuple[OpportunityView, ...]
    total: int
    limit: int
    next_cursor: str | None
    group_counts: dict[StageGroup, int]
    stale_count: int


class GetStageCatalogUseCase:
    def execute(self) -> tuple[StageDefinition, ...]:
        return list_stage_definitions()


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

        today = self._today_provider()
        opportunities = self._repo.list_all()

        group_counts: dict[StageGroup, int] = {group: 0 for group in StageGroup}
        stale_count = 0
        views: list[OpportunityView] = []

        for opp in opportunities:
            group_counts[opp.stage_group] += 1
            days = opp.days_since_activity(today)
            stale = opp.is_stale(today, stale_after_days=self._stale_after_days)
            if stale:
                stale_count += 1
            views.append(
                OpportunityView(
                    opportunity=opp,
                    is_stale=stale,
                    days_since_activity=days,
                )
            )

        total = len(views)
        page_items = tuple(views[offset : offset + limit])
        next_offset = offset + limit
        next_cursor = str(next_offset) if next_offset < total else None

        return OpportunityListResult(
            items=page_items,
            total=total,
            limit=limit,
            next_cursor=next_cursor,
            group_counts=group_counts,
            stale_count=stale_count,
        )
