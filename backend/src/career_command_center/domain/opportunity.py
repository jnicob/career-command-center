from __future__ import annotations

from dataclasses import dataclass, replace
from datetime import date

from career_command_center.domain.stages import Stage, StageGroup, stage_group_for

STALE_ELIGIBLE_STAGES: frozenset[Stage] = frozenset({Stage.APPLIED, Stage.VIEWED})
DEFAULT_STALE_DAYS = 30


@dataclass(frozen=True, slots=True)
class Salary:
    min: int | float | None = None
    max: int | float | None = None
    currency: str | None = None
    period: str | None = None
    source_text: str | None = None


@dataclass(frozen=True, slots=True)
class Score:
    total: int | float | None = None
    experience: int | float | None = None
    stack: int | float | None = None
    seniority: int | float | None = None
    conditions: int | float | None = None
    strategic_interest: int | float | None = None
    scored_at: str | None = None


@dataclass(frozen=True, slots=True)
class Contact:
    name: str
    role: str | None = None
    email: str | None = None
    channel: str | None = None


@dataclass(frozen=True, slots=True)
class ApplicationQA:
    question: str
    answer: str
    tags: tuple[str, ...] = ()
    asked_at: str | None = None


@dataclass(frozen=True, slots=True)
class HistoryEntry:
    at: str
    from_stage: Stage | None
    to_stage: Stage
    event: str
    comment: str | None = None
    source: str | None = None


@dataclass(frozen=True, slots=True)
class Opportunity:
    id: str
    dedupe_key: str
    company: str
    role: str
    stage: Stage
    last_activity_at: date
    profile_focus: str = ""
    cv_variant: str = ""
    location: str = ""
    work_mode: str = ""
    employment_type: str = ""
    language: tuple[str, ...] = ()
    salary: Salary | None = None
    official_url: str | None = None
    source_urls: tuple[str, ...] = ()
    company_url: str | None = None
    source: str = ""
    sheet_rows: tuple[int | str, ...] = ()
    applied_at: date | None = None
    score: Score | None = None
    company_summary: str | None = None
    contacts: tuple[Contact, ...] = ()
    application_qa: tuple[ApplicationQA, ...] = ()
    rejection_reason: str | None = None
    learnings: str | None = None
    next_action: str | None = None
    next_action_due: date | None = None
    history: tuple[HistoryEntry, ...] = ()
    private_notes: str | None = None

    @property
    def stage_group(self) -> StageGroup:
        return stage_group_for(self.stage)

    def days_since_activity(self, today: date) -> int:
        delta = (today - self.last_activity_at).days
        return max(delta, 0)

    def is_stale(self, today: date, *, stale_after_days: int = DEFAULT_STALE_DAYS) -> bool:
        if self.stage not in STALE_ELIGIBLE_STAGES:
            return False
        return self.days_since_activity(today) > stale_after_days

    def transition_stage(
        self,
        *,
        to_stage: Stage,
        today: date,
        at_iso: str,
        comment: str | None = None,
        event: str | None = None,
        rejection_reason: str | None = None,
        learnings: str | None = None,
        next_action: str | None = None,
        next_action_due: date | None = None,
        update_next_action: bool = False,
        source: str = "manual",
    ) -> Opportunity:
        entry = HistoryEntry(
            at=at_iso,
            from_stage=self.stage,
            to_stage=to_stage,
            event=event or f"Stage changed to {to_stage.value}",
            comment=comment.strip() if comment and comment.strip() else None,
            source=source,
        )
        return replace(
            self,
            stage=to_stage,
            last_activity_at=today,
            rejection_reason=(
                rejection_reason if rejection_reason is not None else self.rejection_reason
            ),
            learnings=learnings if learnings is not None else self.learnings,
            next_action=next_action if update_next_action else self.next_action,
            next_action_due=next_action_due if update_next_action else self.next_action_due,
            history=(*self.history, entry),
        )
