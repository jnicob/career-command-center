from __future__ import annotations

from collections import Counter
from collections.abc import Callable
from dataclasses import dataclass
from datetime import date

from career_command_center.application.ports import OfferRepository
from career_command_center.domain.opportunity import DEFAULT_STALE_DAYS, Opportunity
from career_command_center.domain.stages import Stage, StageGroup

INTERVIEW_STAGES: frozenset[Stage] = frozenset(
    {
        Stage.RECRUITER,
        Stage.TECHNICAL,
        Stage.ARCHITECTURE,
        Stage.FINAL,
        Stage.OFFER,
        Stage.ACCEPTED,
    }
)

ACTIVE_ATTENTION_DAYS = 5


@dataclass(frozen=True, slots=True)
class FollowUpPriority:
    opportunity_id: str
    company: str
    role: str
    stage: Stage
    reason_code: str
    days_since_activity: int
    next_action: str | None
    next_action_due: date | None


@dataclass(frozen=True, slots=True)
class RejectionPattern:
    reason: str
    count: int


@dataclass(frozen=True, slots=True)
class LearningEntry:
    opportunity_id: str
    company: str
    stage: Stage
    learning: str


@dataclass(frozen=True, slots=True)
class FocusBreakdownRow:
    focus: str
    total: int
    active: int
    interviews_reached: int
    closed: int
    response_rate_pct: int


@dataclass(frozen=True, slots=True)
class CvVariantBreakdownRow:
    cv_variant: str
    total: int
    interviews_reached: int
    response_rate_pct: int


@dataclass(frozen=True, slots=True)
class DataGapsSummary:
    missing_url_active_or_saved: int
    missing_url_ids: tuple[str, ...]
    active_missing_next_action: int
    total_qa_entries: int


@dataclass(frozen=True, slots=True)
class PipelineInsightsResult:
    follow_up_priorities: tuple[FollowUpPriority, ...]
    rejection_patterns: tuple[RejectionPattern, ...]
    recent_learnings: tuple[LearningEntry, ...]
    focus_breakdown: tuple[FocusBreakdownRow, ...]
    cv_variant_breakdown: tuple[CvVariantBreakdownRow, ...]
    data_gaps: DataGapsSummary


def _reached_interview(opp: Opportunity) -> bool:
    if opp.stage in INTERVIEW_STAGES:
        return True
    return any(entry.to_stage in INTERVIEW_STAGES for entry in opp.history)


def _priority_rank(reason_code: str) -> int:
    order = {
        "overdue_reminder": 0,
        "active_needs_attention": 1,
        "stale_waiting": 2,
        "upcoming_reminder": 3,
    }
    return order.get(reason_code, 9)


class GetPipelineInsightsUseCase:
    def __init__(
        self,
        repo: OfferRepository,
        today_provider: Callable[[], date] = date.today,
        stale_after_days: int = DEFAULT_STALE_DAYS,
    ) -> None:
        self._repo = repo
        self._today_provider = today_provider
        self._stale_after_days = stale_after_days

    def execute(self) -> PipelineInsightsResult:
        today = self._today_provider()
        opportunities = self._repo.list_all()

        priorities: list[FollowUpPriority] = []
        rejection_counter: Counter[str] = Counter()
        learnings: list[tuple[date, LearningEntry]] = []

        focus_stats: dict[str, dict[str, int]] = {}
        cv_stats: dict[str, dict[str, int]] = {}
        missing_url_ids: list[str] = []
        active_missing_next_action = 0
        total_qa_entries = 0

        for opp in opportunities:
            days = opp.days_since_activity(today)
            stale = opp.is_stale(today, stale_after_days=self._stale_after_days)
            total_qa_entries += len(opp.application_qa)

            has_posting_url = bool(opp.official_url or opp.source_urls)
            if not has_posting_url and opp.stage_group in {StageGroup.ACTIVE, StageGroup.PRE_APPLY}:
                missing_url_ids.append(opp.id)
            if opp.stage_group == StageGroup.ACTIVE and not (opp.next_action or opp.next_action_due):
                active_missing_next_action += 1

            # Priority classification
            reason_code: str | None = None
            if opp.next_action_due is not None and opp.next_action_due < today:
                reason_code = "overdue_reminder"
            elif opp.stage_group == StageGroup.ACTIVE and days >= ACTIVE_ATTENTION_DAYS:
                reason_code = "active_needs_attention"
            elif stale:
                reason_code = "stale_waiting"
            elif opp.next_action_due is not None and opp.stage_group != StageGroup.CLOSED:
                reason_code = "upcoming_reminder"

            if reason_code is not None:
                priorities.append(
                    FollowUpPriority(
                        opportunity_id=opp.id,
                        company=opp.company,
                        role=opp.role,
                        stage=opp.stage,
                        reason_code=reason_code,
                        days_since_activity=days,
                        next_action=opp.next_action,
                        next_action_due=opp.next_action_due,
                    )
                )

            if opp.rejection_reason and opp.rejection_reason.strip():
                rejection_counter[opp.rejection_reason.strip()] += 1
            if opp.learnings and opp.learnings.strip():
                learnings.append(
                    (
                        opp.last_activity_at,
                        LearningEntry(
                            opportunity_id=opp.id,
                            company=opp.company,
                            stage=opp.stage,
                            learning=opp.learnings.strip(),
                        ),
                    )
                )

            # Focus & CV conversion metrics (exclude pre-apply from denominator)
            submitted = opp.stage_group != StageGroup.PRE_APPLY
            interviewed = _reached_interview(opp)

            focus_key = opp.profile_focus or "unspecified"
            f_row = focus_stats.setdefault(
                focus_key,
                {"total": 0, "submitted": 0, "active": 0, "interviews": 0, "closed": 0},
            )
            f_row["total"] += 1
            if submitted:
                f_row["submitted"] += 1
            if opp.stage_group == StageGroup.ACTIVE:
                f_row["active"] += 1
            if opp.stage_group == StageGroup.CLOSED:
                f_row["closed"] += 1
            if interviewed:
                f_row["interviews"] += 1

            cv_key = opp.cv_variant or "unspecified"
            c_row = cv_stats.setdefault(
                cv_key,
                {"total": 0, "submitted": 0, "interviews": 0},
            )
            c_row["total"] += 1
            if submitted:
                c_row["submitted"] += 1
            if interviewed:
                c_row["interviews"] += 1

        priorities.sort(
            key=lambda p: (
                _priority_rank(p.reason_code),
                p.next_action_due or date.max,
                -p.days_since_activity,
                p.company.lower(),
            )
        )

        rejection_patterns = tuple(
            RejectionPattern(reason=reason, count=count)
            for reason, count in rejection_counter.most_common(10)
        )
        learnings.sort(key=lambda pair: pair[0], reverse=True)
        recent_learnings = tuple(entry for _, entry in learnings[:10])

        focus_rows = tuple(
            FocusBreakdownRow(
                focus=focus,
                total=stats["total"],
                active=stats["active"],
                interviews_reached=stats["interviews"],
                closed=stats["closed"],
                response_rate_pct=(
                    round((stats["interviews"] / stats["submitted"]) * 100)
                    if stats["submitted"] > 0
                    else 0
                ),
            )
            for focus, stats in sorted(
                focus_stats.items(),
                key=lambda item: (-item[1]["total"], item[0]),
            )
        )

        cv_rows = tuple(
            CvVariantBreakdownRow(
                cv_variant=variant,
                total=stats["total"],
                interviews_reached=stats["interviews"],
                response_rate_pct=(
                    round((stats["interviews"] / stats["submitted"]) * 100)
                    if stats["submitted"] > 0
                    else 0
                ),
            )
            for variant, stats in sorted(
                cv_stats.items(),
                key=lambda item: (-item[1]["total"], item[0]),
            )
        )

        return PipelineInsightsResult(
            follow_up_priorities=tuple(priorities[:15]),
            rejection_patterns=rejection_patterns,
            recent_learnings=recent_learnings,
            focus_breakdown=focus_rows,
            cv_variant_breakdown=cv_rows,
            data_gaps=DataGapsSummary(
                missing_url_active_or_saved=len(missing_url_ids),
                missing_url_ids=tuple(missing_url_ids),
                active_missing_next_action=active_missing_next_action,
                total_qa_entries=total_qa_entries,
            ),
        )
