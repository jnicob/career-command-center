from __future__ import annotations

from datetime import date

import pytest

from career_command_center.domain.stages import Stage, StageGroup
from tests.factories import make_opportunity


def test_opportunity_derives_stage_group_from_stage() -> None:
    opp = make_opportunity(stage=Stage.TECHNICAL)
    assert opp.stage_group == StageGroup.ACTIVE

    closed = make_opportunity(stage=Stage.REJECTED)
    assert closed.stage_group == StageGroup.CLOSED


@pytest.mark.parametrize("stage", [Stage.APPLIED, Stage.VIEWED])
def test_stale_detection_triggers_strictly_after_threshold_days(stage: Stage) -> None:
    today = date(2026, 12, 3)

    exactly_30_days = make_opportunity(stage=stage, last_activity_at=date(2026, 11, 3))
    assert exactly_30_days.days_since_activity(today) == 30
    assert exactly_30_days.is_stale(today, stale_after_days=30) is False

    thirty_one_days = make_opportunity(stage=stage, last_activity_at=date(2026, 11, 2))
    assert thirty_one_days.days_since_activity(today) == 31
    assert thirty_one_days.is_stale(today, stale_after_days=30) is True


@pytest.mark.parametrize(
    "stage",
    [
        Stage.SAVED,
        Stage.PREPARING,
        Stage.GHOSTED,
        Stage.ON_HOLD,
        Stage.RECRUITER,
        Stage.TECHNICAL,
        Stage.REJECTED,
        Stage.ACCEPTED,
    ],
)
def test_stale_detection_never_flags_non_waiting_applied_stages(stage: Stage) -> None:
    today = date(2026, 12, 3)
    old_opp = make_opportunity(stage=stage, last_activity_at=date(2026, 9, 1))
    assert old_opp.is_stale(today, stale_after_days=30) is False


def test_days_since_activity_clamps_future_dates_to_zero() -> None:
    today = date(2026, 12, 3)
    future_opp = make_opportunity(last_activity_at=date(2026, 12, 10))
    assert future_opp.days_since_activity(today) == 0
    assert future_opp.is_stale(today) is False
