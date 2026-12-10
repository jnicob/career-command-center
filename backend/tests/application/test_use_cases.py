from __future__ import annotations

from datetime import date

import pytest

from career_command_center.application.use_cases import (
    AddApplicationQACommand,
    AddApplicationQAUseCase,
    CreateOpportunityCommand,
    CreateOpportunityUseCase,
    DeleteApplicationQAUseCase,
    GetOpportunityUseCase,
    GetPipelineInsightsUseCase,
    GetStageCatalogUseCase,
    ListOpportunitiesUseCase,
    ListRemindersUseCase,
    MarkStaleAsGhostedUseCase,
    OpportunityFilters,
    SearchApplicationQAUseCase,
    SortDirection,
    SortField,
    TransitionStageCommand,
    TransitionStageUseCase,
    UpdateOpportunityCommand,
    UpdateOpportunityUseCase,
)
from career_command_center.domain.errors import (
    DuplicateOpportunityError,
    InvalidPaginationError,
    OpportunityNotFoundError,
)
from career_command_center.domain.opportunity import ApplicationQA, Score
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


def test_list_opportunities_returns_stage_counts_facets_and_applies_combinable_filters() -> None:
    repo = InMemoryOfferRepository(
        opportunities=[
            make_opportunity(
                id="opp-1",
                company="Acme Health",
                role="FHIR Engineer",
                stage=Stage.TECHNICAL,
                profile_focus="healthcare",
                source="linkedin",
                applied_at=date(2026, 12, 1),
                last_activity_at=date(2026, 12, 2),
                next_action="Prep API round",
                next_action_due=date(2026, 12, 5),
                private_notes="Focus on HL7 messaging",
            ),
            make_opportunity(
                id="opp-2",
                company="Nimbus AI",
                role="Full-Stack Engineer",
                stage=Stage.APPLIED,
                profile_focus="ai_platform",
                source="referral",
                applied_at=date(2026, 10, 10),
                last_activity_at=date(2026, 10, 10),
            ),
            make_opportunity(
                id="opp-3",
                company="Beta Cloud",
                role="Backend Engineer",
                stage=Stage.REJECTED,
                profile_focus="backend",
                source="linkedin",
                applied_at=date(2026, 11, 20),
                last_activity_at=date(2026, 11, 25),
            ),
        ]
    )
    use_case = ListOpportunitiesUseCase(repo=repo, today_provider=lambda: date(2026, 12, 3))

    by_stage = use_case.execute(filters=OpportunityFilters(stages=(Stage.TECHNICAL,)))
    assert by_stage.total == 1
    assert by_stage.unfiltered_total == 3
    assert by_stage.stage_counts[Stage.TECHNICAL] == 1
    assert by_stage.stage_counts[Stage.APPLIED] == 1
    assert by_stage.stage_counts[Stage.SAVED] == 0
    assert by_stage.reminder_count == 1
    assert by_stage.available_focuses == ("ai_platform", "backend", "healthcare")
    assert by_stage.available_sources == ("linkedin", "referral")
    assert [i.opportunity.id for i in by_stage.items] == ["opp-1"]

    by_search = use_case.execute(filters=OpportunityFilters(q="hl7"))
    assert [i.opportunity.id for i in by_search.items] == ["opp-1"]

    by_stale = use_case.execute(filters=OpportunityFilters(stale_only=True))
    assert [i.opportunity.id for i in by_stale.items] == ["opp-2"]

    by_reminder = use_case.execute(filters=OpportunityFilters(has_reminder=True))
    assert [i.opportunity.id for i in by_reminder.items] == ["opp-1"]

    by_date_and_source = use_case.execute(
        filters=OpportunityFilters(
            source="linkedin",
            date_from=date(2026, 11, 1),
            date_to=date(2026, 11, 30),
        )
    )
    assert [i.opportunity.id for i in by_date_and_source.items] == ["opp-3"]


def test_list_opportunities_sorts_by_company_stage_activity_score_and_sinks_nulls() -> None:
    repo = InMemoryOfferRepository(
        opportunities=[
            make_opportunity(
                id="opp-c",
                company="Zeta Inc",
                stage=Stage.SAVED,
                last_activity_at=date(2026, 12, 1),
                score=Score(total=70),
                next_action_due=None,
            ),
            make_opportunity(
                id="opp-a",
                company="Alpha Labs",
                stage=Stage.TECHNICAL,
                last_activity_at=date(2026, 12, 3),
                score=Score(total=95),
                next_action_due=date(2026, 12, 6),
            ),
            make_opportunity(
                id="opp-b",
                company="Beta Corp",
                stage=Stage.APPLIED,
                last_activity_at=date(2026, 12, 2),
                score=None,
                next_action_due=date(2026, 12, 4),
            ),
        ]
    )
    use_case = ListOpportunitiesUseCase(repo=repo, today_provider=lambda: date(2026, 12, 3))

    by_company_asc = use_case.execute(sort_by=SortField.COMPANY, sort_dir=SortDirection.ASC)
    assert [i.opportunity.id for i in by_company_asc.items] == ["opp-a", "opp-b", "opp-c"]

    by_stage_asc = use_case.execute(sort_by=SortField.STAGE, sort_dir=SortDirection.ASC)
    assert [i.opportunity.id for i in by_stage_asc.items] == ["opp-c", "opp-b", "opp-a"]

    by_activity_desc = use_case.execute(
        sort_by=SortField.LAST_ACTIVITY, sort_dir=SortDirection.DESC
    )
    assert [i.opportunity.id for i in by_activity_desc.items] == ["opp-a", "opp-b", "opp-c"]

    # Null score sinks to the bottom in BOTH asc and desc
    by_score_desc = use_case.execute(sort_by=SortField.SCORE, sort_dir=SortDirection.DESC)
    assert [i.opportunity.id for i in by_score_desc.items] == ["opp-a", "opp-c", "opp-b"]
    by_score_asc = use_case.execute(sort_by=SortField.SCORE, sort_dir=SortDirection.ASC)
    assert [i.opportunity.id for i in by_score_asc.items] == ["opp-c", "opp-a", "opp-b"]

    # Null next_action_due sinks to bottom
    by_due_asc = use_case.execute(
        sort_by=SortField.NEXT_ACTION_DUE, sort_dir=SortDirection.ASC
    )
    assert [i.opportunity.id for i in by_due_asc.items] == ["opp-b", "opp-a", "opp-c"]


def test_transition_stage_appends_history_and_updates_closed_or_followup_fields() -> None:
    repo = InMemoryOfferRepository(
        opportunities=[make_opportunity(id="opp-1", stage=Stage.APPLIED)]
    )
    uc = TransitionStageUseCase(repo=repo, today_provider=lambda: date(2026, 12, 4))

    updated = uc.execute(
        TransitionStageCommand(
            opportunity_id="opp-1",
            to_stage=Stage.ON_HOLD,
            comment="Paused until January",
            next_action="Send follow-up email",
            next_action_due=date(2027, 1, 10),
            update_next_action=True,
        )
    )
    assert updated.opportunity.stage == Stage.ON_HOLD
    assert updated.opportunity.next_action == "Send follow-up email"
    assert updated.opportunity.next_action_due == date(2027, 1, 10)
    assert len(updated.opportunity.history) == 1
    assert updated.opportunity.history[-1].from_stage == Stage.APPLIED
    assert updated.opportunity.history[-1].to_stage == Stage.ON_HOLD
    assert updated.opportunity.history[-1].comment == "Paused until January"
    assert updated.opportunity.history[-1].source == "manual"

    closed = uc.execute(
        TransitionStageCommand(
            opportunity_id="opp-1",
            to_stage=Stage.REJECTED,
            comment="Role filled internally",
            rejection_reason="Internal hire",
            learnings="Highlight distributed systems earlier",
        )
    )
    assert closed.opportunity.stage == Stage.REJECTED
    assert closed.opportunity.rejection_reason == "Internal hire"
    assert closed.opportunity.learnings == "Highlight distributed systems earlier"
    assert len(closed.opportunity.history) == 2

    with pytest.raises(OpportunityNotFoundError):
        uc.execute(TransitionStageCommand(opportunity_id="missing", to_stage=Stage.GHOSTED))


def test_mark_stale_as_ghosted_transitions_only_stale_opportunities() -> None:
    repo = InMemoryOfferRepository(
        opportunities=[
            make_opportunity(id="stale-1", stage=Stage.APPLIED, last_activity_at=date(2026, 10, 1)),
            make_opportunity(id="fresh-1", stage=Stage.APPLIED, last_activity_at=date(2026, 12, 1)),
            make_opportunity(id="active-old", stage=Stage.RECRUITER, last_activity_at=date(2026, 9, 1)),
        ]
    )
    uc = MarkStaleAsGhostedUseCase(repo=repo, today_provider=lambda: date(2026, 12, 4))

    # Empty selection must NEVER trigger a global sweep
    assert uc.execute(opportunity_ids=()) == ()
    assert uc.execute(opportunity_ids=None, apply_all=False) == ()
    assert {o.id: o.stage for o in repo.list_all()}["stale-1"] == Stage.APPLIED

    # Explicit global sweep transitions only stale applied/viewed opportunities
    updated_ids = uc.execute(apply_all=True)
    assert updated_ids == ("stale-1",)
    stored = {o.id: o for o in repo.list_all()}
    assert stored["stale-1"].stage == Stage.GHOSTED
    assert stored["stale-1"].history[-1].source == "manual"
    assert stored["fresh-1"].stage == Stage.APPLIED
    assert stored["active-old"].stage == Stage.RECRUITER


def test_list_reminders_orders_overdue_first_then_upcoming() -> None:
    repo = InMemoryOfferRepository(
        opportunities=[
            make_opportunity(id="no-rem", next_action=None, next_action_due=None),
            make_opportunity(id="upcoming", next_action="Prep", next_action_due=date(2026, 12, 10)),
            make_opportunity(id="overdue", next_action="Follow up", next_action_due=date(2026, 12, 1)),
            make_opportunity(id="nodate", next_action="Send portfolio", next_action_due=None),
        ]
    )
    uc = ListRemindersUseCase(repo=repo, today_provider=lambda: date(2026, 12, 4))
    res = uc.execute()
    assert [r.opportunity.id for r in res.items] == ["overdue", "upcoming", "nodate"]
    assert res.overdue_count == 1
    assert res.items[0].is_overdue is True
    assert res.items[1].is_overdue is False


def test_create_get_update_opportunity_and_search_qa_bank() -> None:
    repo = InMemoryOfferRepository()
    today_fn = lambda: date(2026, 12, 4)

    create_uc = CreateOpportunityUseCase(repo=repo, today_provider=today_fn)
    created = create_uc.execute(
        CreateOpportunityCommand(
            company="Helios Health",
            role="Senior Integration Engineer",
            stage=Stage.APPLIED,
            profile_focus="healthcare",
            cv_variant="healthcare",
            location="Remote (EU)",
            official_url="https://example.com/helios",
            salary_source_text="55k-65k EUR",
            private_notes="Strong FHIR team",
            application_qa=(
                ApplicationQA(
                    question="Target gross salary?",
                    answer="55k-65k EUR",
                    tags=("salary", "compensation"),
                    asked_at="2026-12-04",
                ),
            ),
        )
    )
    assert created.opportunity.company == "Helios Health"
    assert len(created.opportunity.history) == 1
    assert created.opportunity.history[0].source == "manual"

    # Duplicate dedupe_key rejected with 409 domain error
    with pytest.raises(DuplicateOpportunityError):
        create_uc.execute(
            CreateOpportunityCommand(
                company="Helios Health",
                role="Senior Integration Engineer",
                stage=Stage.APPLIED,
            )
        )

    get_uc = GetOpportunityUseCase(repo=repo, today_provider=today_fn)
    fetched = get_uc.execute(created.opportunity.id)
    assert fetched.opportunity.id == created.opportunity.id

    update_uc = UpdateOpportunityUseCase(repo=repo, today_provider=today_fn)
    updated = update_uc.execute(
        UpdateOpportunityCommand(
            opportunity_id=created.opportunity.id,
            company_url="https://example.com/helios-home",
            private_notes="Updated call prep notes",
            application_qa=(
                *created.opportunity.application_qa,
                ApplicationQA(
                    question="Notice period?",
                    answer="2 weeks",
                    tags=("availability",),
                    asked_at="2026-12-04",
                ),
            ),
        )
    )
    assert updated.opportunity.company_url == "https://example.com/helios-home"
    assert updated.opportunity.private_notes == "Updated call prep notes"
    assert len(updated.opportunity.application_qa) == 2

    qa_uc = SearchApplicationQAUseCase(repo=repo)
    qa_res = qa_uc.execute(q="salary", tag="salary")
    assert qa_res.total == 1
    assert qa_res.items[0].company == "Helios Health"
    assert "availability" in qa_res.available_tags
    assert "salary" in qa_res.available_tags


def test_create_detects_canonical_duplicate_against_abbreviated_historical_dedupe_key() -> None:
    repo = InMemoryOfferRepository(
        opportunities=[
            make_opportunity(
                id="2026-12-01-acme-health-interoperability-engineer",
                dedupe_key="acme-health::interoperability-engineer::2026-12-01",
                company="Acme Health Tech",
                role="Senior Healthcare Interoperability Engineer (HL7 / FHIR)",
                applied_at=date(2026, 12, 1),
            )
        ]
    )
    uc = CreateOpportunityUseCase(repo=repo, today_provider=lambda: date(2026, 12, 1))
    with pytest.raises(DuplicateOpportunityError):
        uc.execute(
            CreateOpportunityCommand(
                company="Acme Health Tech",
                role="Senior Healthcare Interoperability Engineer (HL7 / FHIR)",
                applied_at=date(2026, 12, 1),
            )
        )


def test_atomic_add_and_delete_application_qa_use_cases() -> None:
    repo = InMemoryOfferRepository(opportunities=[make_opportunity(id="opp-qa")])
    add_uc = AddApplicationQAUseCase(repo=repo, today_provider=lambda: date(2026, 12, 4))
    del_uc = DeleteApplicationQAUseCase(repo=repo, today_provider=lambda: date(2026, 12, 4))

    v1 = add_uc.execute(
        AddApplicationQACommand(
            opportunity_id="opp-qa",
            question="Target salary?",
            answer="55k EUR",
            tags=("salary",),
            asked_at="2026-12-04",
        )
    )
    assert len(v1.opportunity.application_qa) == 1

    v2 = add_uc.execute(
        AddApplicationQACommand(
            opportunity_id="opp-qa",
            question="Notice period?",
            answer="15 days",
            tags=("availability",),
            asked_at="2026-12-04",
        )
    )
    assert len(v2.opportunity.application_qa) == 2

    v3 = del_uc.execute(opportunity_id="opp-qa", qa_index=0)
    assert len(v3.opportunity.application_qa) == 1
    assert v3.opportunity.application_qa[0].question == "Notice period?"


def test_pipeline_insights_computes_priorities_rejections_conversion_and_data_gaps() -> None:
    repo = InMemoryOfferRepository(
        opportunities=[
            make_opportunity(
                id="opp-overdue",
                company="Active Overdue Co",
                stage=Stage.TECHNICAL,
                profile_focus="healthcare",
                cv_variant="healthcare",
                last_activity_at=date(2026, 11, 25),
                next_action="Send follow-up",
                next_action_due=date(2026, 12, 1),
                official_url=None,
                source_urls=(),
            ),
            make_opportunity(
                id="opp-stale",
                company="Quiet Waiting Co",
                stage=Stage.APPLIED,
                profile_focus="fullstack",
                cv_variant="fullstack",
                last_activity_at=date(2026, 10, 15),
            ),
            make_opportunity(
                id="opp-rejected",
                company="Closed Learning Co",
                stage=Stage.REJECTED,
                profile_focus="healthcare",
                cv_variant="healthcare",
                last_activity_at=date(2026, 11, 20),
                rejection_reason="Role filled internally",
                learnings="Apply earlier in the cycle",
            ),
        ]
    )
    uc = GetPipelineInsightsUseCase(repo=repo, today_provider=lambda: date(2026, 12, 4))
    insights = uc.execute()

    assert [p.opportunity_id for p in insights.follow_up_priorities][:2] == [
        "opp-overdue",
        "opp-stale",
    ]
    assert insights.follow_up_priorities[0].reason_code == "overdue_reminder"
    assert insights.follow_up_priorities[1].reason_code == "stale_waiting"

    assert insights.rejection_patterns[0].reason == "Role filled internally"
    assert insights.rejection_patterns[0].count == 1
    assert insights.recent_learnings[0].company == "Closed Learning Co"

    focus_by_name = {row.focus: row for row in insights.focus_breakdown}
    assert focus_by_name["healthcare"].total == 2
    assert focus_by_name["healthcare"].interviews_reached == 1
    assert focus_by_name["healthcare"].response_rate_pct == 50

    assert insights.data_gaps.missing_url_active_or_saved == 1
    assert insights.data_gaps.missing_url_ids == ("opp-overdue",)


def test_search_ignores_accents_across_opportunities_qa_and_evidence() -> None:
    from career_command_center.application.use_cases import ListEvidenceUseCase
    from career_command_center.domain.evidence import EvidenceClaim

    class _InMemoryEvidenceRepo:
        def __init__(self, claims: list[EvidenceClaim]) -> None:
            self._claims = claims

        def list_claims(self) -> list[EvidenceClaim]:
            return list(self._claims)

    repo = InMemoryOfferRepository(
        opportunities=[
            make_opportunity(
                id="opp-solaris",
                company="Soláris Técnica",
                role="Desarrollador/a Full-Stack · IA Generativa",
                location="Córdoba, España",
                company_summary="Consultora tecnológica en ingeniería de plataformas",
                application_qa=(
                    ApplicationQA(
                        question="¿Cuál es tu expectativa salarial?",
                        answer="Entre 45k y 55k € en España",
                        tags=("compensación",),
                        asked_at="2026-12-01",
                    ),
                ),
            ),
        ]
    )
    list_uc = ListOpportunitiesUseCase(repo=repo, today_provider=lambda: date(2026, 12, 9))

    assert [i.opportunity.id for i in list_uc.execute(filters=OpportunityFilters(q="sola")).items] == [
        "opp-solaris"
    ]
    assert [i.opportunity.id for i in list_uc.execute(filters=OpportunityFilters(q="Soláris")).items] == [
        "opp-solaris"
    ]
    assert [i.opportunity.id for i in list_uc.execute(filters=OpportunityFilters(q="cordoba")).items] == [
        "opp-solaris"
    ]
    assert [i.opportunity.id for i in list_uc.execute(filters=OpportunityFilters(q="tecnologica")).items] == [
        "opp-solaris"
    ]

    qa_uc = SearchApplicationQAUseCase(repo=repo)
    assert qa_uc.execute(q="cual").total == 1
    assert qa_uc.execute(company="solaris tecnica").total == 1
    assert qa_uc.execute(tag="compensacion").total == 1

    evidence_uc = ListEvidenceUseCase(
        repo=_InMemoryEvidenceRepo(
            [
                EvidenceClaim(
                    id="claim-1",
                    claim="Arquitectura de plataformas de APIs en producción",
                    result="Reducción del tiempo de integración",
                    technologies=("Python",),
                    classification="evidenciada",
                    experience_id="exp-1",
                    notes=None,
                )
            ]
        )
    )
    assert evidence_uc.execute(q="produccion").total == 1
    assert evidence_uc.execute(q="reduccion").total == 1


def test_transition_stage_accepts_optional_changed_at_date_and_defaults_to_today() -> None:
    repo = InMemoryOfferRepository(
        opportunities=[
            make_opportunity(
                id="opp-1",
                stage=Stage.APPLIED,
                applied_at=date(2026, 11, 26),
                last_activity_at=date(2026, 11, 26),
            )
        ]
    )
    uc = TransitionStageUseCase(repo=repo, today_provider=lambda: date(2026, 12, 9))

    backdated = uc.execute(
        TransitionStageCommand(
            opportunity_id="opp-1",
            to_stage=Stage.REJECTED,
            comment="Rejection email received Dec 3",
            changed_at=date(2026, 12, 3),
            source="assistant_sync",
        )
    )
    assert backdated.opportunity.stage == Stage.REJECTED
    assert backdated.opportunity.last_activity_at == date(2026, 12, 3)
    assert backdated.days_since_activity == 6
    assert backdated.opportunity.history[-1].at == "2026-12-03T12:00:00Z"

    default_today = uc.execute(
        TransitionStageCommand(
            opportunity_id="opp-1",
            to_stage=Stage.RECRUITER,
            comment="Reopened today",
        )
    )
    assert default_today.opportunity.last_activity_at == date(2026, 12, 9)
    assert default_today.days_since_activity == 0
    assert default_today.opportunity.history[-1].at.startswith("2026-12-09T")







