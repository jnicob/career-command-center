from __future__ import annotations

from datetime import date

import pytest

from career_command_center.application.use_cases import (
    GetStageCatalogUseCase,
    ListOpportunitiesUseCase,
)
from career_command_center.domain.errors import InvalidPaginationError
from career_command_center.domain.stages import Stage, StageGroup
from career_command_center.infrastructure.repositories.in_memory import InMemoryOfferRepository
from tests.factories import make_opportunity


def test_get_stage_catalog_returns_all_15_stages() -> None:
    use_case = GetStageCatalogUseCase()
    catalog = use_case.execute()
    assert len(catalog) == 15
    assert catalog[0].code == Stage.SAVED
    assert catalog[-1].code == Stage.CLOSED


def test_list_opportunities_computes_group_counts_and_stale_flags() -> None:
    repo = InMemoryOfferRepository(
        opportunities=[
            make_opportunity(
                id="opp-1",
                company="Active Co",
                stage=Stage.TECHNICAL,
                last_activity_at=date(2026, 12, 2),
            ),
            make_opportunity(
                id="opp-2",
                company="Stale Co",
                stage=Stage.APPLIED,
                last_activity_at=date(2026, 10, 15),
            ),
            make_opportunity(
                id="opp-3",
                company="Closed Co",
                stage=Stage.REJECTED,
                last_activity_at=date(2026, 10, 1),
            ),
        ]
    )
    use_case = ListOpportunitiesUseCase(repo=repo, today_provider=lambda: date(2026, 12, 3))

    result = use_case.execute(limit=50)

    assert result.total == 3
    assert result.limit == 50
    assert result.next_cursor is None
    assert len(result.items) == 3
    assert result.stale_count == 1
    assert result.group_counts == {
        StageGroup.PRE_APPLY: 0,
        StageGroup.WAITING: 1,
        StageGroup.ACTIVE: 1,
        StageGroup.CLOSED: 1,
    }
    by_id = {item.opportunity.id: item for item in result.items}
    assert by_id["opp-2"].is_stale is True
    assert by_id["opp-2"].days_since_activity == 49
    assert by_id["opp-1"].is_stale is False


def test_list_opportunities_paginates_with_cursor() -> None:
    opps = [
        make_opportunity(id=f"opp-{i}", company=f"Company {i}")
        for i in range(5)
    ]
    repo = InMemoryOfferRepository(opportunities=opps)
    use_case = ListOpportunitiesUseCase(repo=repo, today_provider=lambda: date(2026, 12, 3))

    page1 = use_case.execute(limit=2)
    assert [item.opportunity.id for item in page1.items] == ["opp-0", "opp-1"]
    assert page1.total == 5
    assert page1.next_cursor == "2"

    page2 = use_case.execute(limit=2, cursor=page1.next_cursor)
    assert [item.opportunity.id for item in page2.items] == ["opp-2", "opp-3"]
    assert page2.next_cursor == "4"

    page3 = use_case.execute(limit=2, cursor=page2.next_cursor)
    assert [item.opportunity.id for item in page3.items] == ["opp-4"]
    assert page3.next_cursor is None


def test_list_opportunities_rejects_invalid_limit_or_cursor() -> None:
    repo = InMemoryOfferRepository(opportunities=[])
    use_case = ListOpportunitiesUseCase(repo=repo, today_provider=lambda: date(2026, 12, 3))

    with pytest.raises(InvalidPaginationError):
        use_case.execute(limit=0)

    with pytest.raises(InvalidPaginationError):
        use_case.execute(limit=501)

    with pytest.raises(InvalidPaginationError):
        use_case.execute(limit=10, cursor="not-a-number")

    with pytest.raises(InvalidPaginationError):
        use_case.execute(limit=10, cursor="-1")
