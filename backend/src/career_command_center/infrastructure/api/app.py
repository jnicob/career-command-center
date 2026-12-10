from __future__ import annotations

from collections.abc import Callable
from datetime import date

from fastapi import FastAPI, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from career_command_center.application.ports import EvidenceRepository, OfferRepository
from career_command_center.application.use_cases import (
    DEFAULT_PAGE_LIMIT,
    UNSET,
    AddApplicationQACommand,
    AddApplicationQAUseCase,
    CreateOpportunityCommand,
    CreateOpportunityUseCase,
    DeleteApplicationQAUseCase,
    GetOpportunityUseCase,
    GetPipelineInsightsUseCase,
    GetStageCatalogUseCase,
    ListEvidenceUseCase,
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
    DomainError,
    DuplicateOpportunityError,
    InvalidPaginationError,
    InvalidTrackerDataError,
    OpportunityNotFoundError,
    StorageIOError,
    TrackerNotFoundError,
)
from career_command_center.domain.opportunity import ApplicationQA, Contact, Score
from career_command_center.domain.stages import Stage, StageGroup
from career_command_center.infrastructure.api.schemas import (
    ApplicationQADTO,
    ApplicationQASearchResponseDTO,
    CreateOpportunityRequestDTO,
    EvidenceListResponseDTO,
    HealthResponseDTO,
    MarkStaleGhostedRequestDTO,
    MarkStaleGhostedResponseDTO,
    OpportunityDetailDTO,
    OpportunityListResponseDTO,
    OpportunitySummaryDTO,
    PipelineInsightsResponseDTO,
    ReminderListResponseDTO,
    StageCatalogResponseDTO,
    StageDefinitionDTO,
    StageTransitionRequestDTO,
    UpdateOpportunityRequestDTO,
)
from career_command_center.infrastructure.config import Settings, load_settings
from career_command_center.infrastructure.repositories.evidence_repo import (
    YamlEvidenceRepository,
)
from career_command_center.infrastructure.repositories.yaml_repo import YamlOfferRepository

_ERROR_STATUS_MAP: dict[type[DomainError], int] = {
    InvalidPaginationError: 400,
    OpportunityNotFoundError: 404,
    DuplicateOpportunityError: 409,
    TrackerNotFoundError: 503,
    StorageIOError: 503,
    InvalidTrackerDataError: 500,
}


def create_app(
    *,
    settings: Settings | None = None,
    repo: OfferRepository | None = None,
    evidence_repo: EvidenceRepository | None = None,
    today_provider: Callable[[], date] = date.today,
) -> FastAPI:
    resolved_settings = settings or load_settings()
    resolved_repo: OfferRepository = repo or YamlOfferRepository(
        data_dir=resolved_settings.career_data_dir
    )
    resolved_evidence_repo: EvidenceRepository = evidence_repo or YamlEvidenceRepository(
        data_dir=resolved_settings.career_data_dir
    )

    stage_catalog_uc = GetStageCatalogUseCase()
    list_opportunities_uc = ListOpportunitiesUseCase(
        repo=resolved_repo,
        today_provider=today_provider,
        stale_after_days=resolved_settings.stale_after_days,
    )
    transition_stage_uc = TransitionStageUseCase(
        repo=resolved_repo,
        today_provider=today_provider,
        stale_after_days=resolved_settings.stale_after_days,
    )
    mark_stale_ghosted_uc = MarkStaleAsGhostedUseCase(
        repo=resolved_repo,
        today_provider=today_provider,
        stale_after_days=resolved_settings.stale_after_days,
    )
    list_reminders_uc = ListRemindersUseCase(
        repo=resolved_repo,
        today_provider=today_provider,
    )
    get_opportunity_uc = GetOpportunityUseCase(
        repo=resolved_repo,
        today_provider=today_provider,
        stale_after_days=resolved_settings.stale_after_days,
    )
    create_opportunity_uc = CreateOpportunityUseCase(
        repo=resolved_repo,
        today_provider=today_provider,
        stale_after_days=resolved_settings.stale_after_days,
    )
    update_opportunity_uc = UpdateOpportunityUseCase(
        repo=resolved_repo,
        today_provider=today_provider,
        stale_after_days=resolved_settings.stale_after_days,
    )
    search_qa_uc = SearchApplicationQAUseCase(repo=resolved_repo)
    list_evidence_uc = ListEvidenceUseCase(repo=resolved_evidence_repo)
    add_qa_uc = AddApplicationQAUseCase(
        repo=resolved_repo,
        today_provider=today_provider,
        stale_after_days=resolved_settings.stale_after_days,
    )
    delete_qa_uc = DeleteApplicationQAUseCase(
        repo=resolved_repo,
        today_provider=today_provider,
        stale_after_days=resolved_settings.stale_after_days,
    )
    insights_uc = GetPipelineInsightsUseCase(
        repo=resolved_repo,
        today_provider=today_provider,
        stale_after_days=resolved_settings.stale_after_days,
    )

    app = FastAPI(
        title="Career Command Center API",
        version="0.1.0",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
        allow_credentials=False,
        allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Accept"],
    )

    @app.exception_handler(DomainError)
    async def handle_domain_error(_request: Request, exc: DomainError) -> JSONResponse:
        status_code = _ERROR_STATUS_MAP.get(type(exc), 500)
        return JSONResponse(
            status_code=status_code,
            content={
                "error": {
                    "code": exc.code,
                    "message": exc.message,
                    "details": exc.details,
                }
            },
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        _request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        details = [
            {
                "field": ".".join(str(part) for part in err.get("loc", ())),
                "issue": str(err.get("type", "invalid")),
            }
            for err in exc.errors()
        ]
        return JSONResponse(
            status_code=422,
            content={
                "error": {
                    "code": "validation_error",
                    "message": "Request validation failed.",
                    "details": details,
                }
            },
        )

    @app.get("/api/health", response_model=HealthResponseDTO)
    def get_health() -> HealthResponseDTO:
        return HealthResponseDTO(status="ok", storage="yaml")

    @app.get("/api/stages", response_model=StageCatalogResponseDTO)
    def get_stages() -> StageCatalogResponseDTO:
        definitions = stage_catalog_uc.execute()
        return StageCatalogResponseDTO(
            stages=[StageDefinitionDTO.from_domain(definition) for definition in definitions]
        )

    @app.get("/api/opportunities", response_model=OpportunityListResponseDTO)
    def get_opportunities(
        limit: int = Query(default=DEFAULT_PAGE_LIMIT),
        cursor: str | None = Query(default=None),
        stage: list[Stage] | None = Query(default=None),
        group: list[StageGroup] | None = Query(default=None),
        q: str | None = Query(default=None),
        profile_focus: str | None = Query(default=None),
        source: str | None = Query(default=None),
        has_reminder: bool = Query(default=False),
        stale_only: bool = Query(default=False),
        date_from: date | None = Query(default=None),
        date_to: date | None = Query(default=None),
        sort_by: SortField = Query(default=SortField.LAST_ACTIVITY),
        sort_dir: SortDirection = Query(default=SortDirection.DESC),
    ) -> OpportunityListResponseDTO:
        filters = OpportunityFilters(
            stages=tuple(stage or ()),
            groups=tuple(group or ()),
            q=q,
            profile_focus=profile_focus,
            source=source,
            has_reminder=has_reminder,
            stale_only=stale_only,
            date_from=date_from,
            date_to=date_to,
        )
        result = list_opportunities_uc.execute(
            limit=limit,
            cursor=cursor,
            filters=filters,
            sort_by=sort_by,
            sort_dir=sort_dir,
        )
        return OpportunityListResponseDTO.from_result(result)

    @app.patch(
        "/api/opportunities/{opportunity_id}/stage",
        response_model=OpportunitySummaryDTO,
    )
    def transition_opportunity_stage(
        opportunity_id: str,
        payload: StageTransitionRequestDTO,
    ) -> OpportunitySummaryDTO:
        view = transition_stage_uc.execute(
            TransitionStageCommand(
                opportunity_id=opportunity_id,
                to_stage=payload.to_stage,
                comment=payload.comment,
                event=payload.event,
                rejection_reason=payload.rejection_reason,
                learnings=payload.learnings,
                next_action=payload.next_action,
                next_action_due=payload.next_action_due,
                update_next_action=payload.update_next_action,
                changed_at=payload.changed_at,
                source=payload.source,
            )
        )
        return OpportunitySummaryDTO.from_view(view)

    @app.post(
        "/api/opportunities/mark-stale-ghosted",
        response_model=MarkStaleGhostedResponseDTO,
    )
    def mark_stale_ghosted(
        payload: MarkStaleGhostedRequestDTO,
    ) -> MarkStaleGhostedResponseDTO:
        updated_ids = mark_stale_ghosted_uc.execute(
            opportunity_ids=(
                tuple(payload.opportunity_ids) if payload.opportunity_ids is not None else None
            ),
            apply_all=payload.apply_all,
            comment=payload.comment,
        )
        return MarkStaleGhostedResponseDTO(
            updated_ids=list(updated_ids),
            updated_count=len(updated_ids),
        )

    @app.get("/api/reminders", response_model=ReminderListResponseDTO)
    def get_reminders() -> ReminderListResponseDTO:
        return ReminderListResponseDTO.from_result(list_reminders_uc.execute())

    @app.post(
        "/api/opportunities",
        status_code=201,
        response_model=OpportunityDetailDTO,
    )
    def create_opportunity(
        payload: CreateOpportunityRequestDTO,
    ) -> OpportunityDetailDTO:
        view = create_opportunity_uc.execute(
            CreateOpportunityCommand(
                company=payload.company,
                role=payload.role,
                stage=payload.stage,
                profile_focus=payload.profile_focus,
                cv_variant=payload.cv_variant,
                location=payload.location,
                work_mode=payload.work_mode,
                employment_type=payload.employment_type,
                language=tuple(payload.language),
                salary_source_text=payload.salary_source_text,
                official_url=payload.official_url,
                company_url=payload.company_url,
                source=payload.source,
                applied_at=payload.applied_at,
                company_summary=payload.company_summary,
                next_action=payload.next_action,
                next_action_due=payload.next_action_due,
                private_notes=payload.private_notes,
                score=(
                    Score(
                        total=payload.score.total,
                        experience=payload.score.experience,
                        stack=payload.score.stack,
                        seniority=payload.score.seniority,
                        conditions=payload.score.conditions,
                        strategic_interest=payload.score.strategic_interest,
                        scored_at=payload.score.scored_at,
                    )
                    if payload.score is not None
                    else None
                ),
                application_qa=tuple(
                    ApplicationQA(
                        question=qa.question.strip(),
                        answer=qa.answer.strip(),
                        tags=tuple(t.strip() for t in qa.tags if t.strip()),
                        asked_at=qa.asked_at,
                    )
                    for qa in payload.application_qa
                ),
            )
        )
        return OpportunityDetailDTO.from_detail_view(view)

    @app.get(
        "/api/opportunities/{opportunity_id}",
        response_model=OpportunityDetailDTO,
    )
    def get_opportunity(opportunity_id: str) -> OpportunityDetailDTO:
        return OpportunityDetailDTO.from_detail_view(
            get_opportunity_uc.execute(opportunity_id)
        )

    @app.patch(
        "/api/opportunities/{opportunity_id}",
        response_model=OpportunityDetailDTO,
    )
    def update_opportunity(
        opportunity_id: str,
        payload: UpdateOpportunityRequestDTO,
    ) -> OpportunityDetailDTO:
        fields = payload.model_fields_set
        view = update_opportunity_uc.execute(
            UpdateOpportunityCommand(
                opportunity_id=opportunity_id,
                official_url=payload.official_url if "official_url" in fields else UNSET,
                company_url=payload.company_url if "company_url" in fields else UNSET,
                company_summary=payload.company_summary if "company_summary" in fields else UNSET,
                private_notes=payload.private_notes if "private_notes" in fields else UNSET,
                profile_focus=(
                    payload.profile_focus
                    if ("profile_focus" in fields and payload.profile_focus is not None)
                    else UNSET
                ),
                cv_variant=(
                    payload.cv_variant
                    if ("cv_variant" in fields and payload.cv_variant is not None)
                    else UNSET
                ),
                location=(
                    payload.location
                    if ("location" in fields and payload.location is not None)
                    else UNSET
                ),
                next_action=payload.next_action if "next_action" in fields else UNSET,
                next_action_due=payload.next_action_due if "next_action_due" in fields else UNSET,
                score=(
                    (
                        Score(
                            total=payload.score.total,
                            experience=payload.score.experience,
                            stack=payload.score.stack,
                            seniority=payload.score.seniority,
                            conditions=payload.score.conditions,
                            strategic_interest=payload.score.strategic_interest,
                            scored_at=payload.score.scored_at,
                        )
                        if payload.score is not None
                        else None
                    )
                    if "score" in fields
                    else UNSET
                ),
                contacts=(
                    tuple(
                        Contact(name=c.name, role=c.role, email=c.email, channel=c.channel)
                        for c in payload.contacts
                    )
                    if payload.contacts is not None
                    else UNSET
                ),
                application_qa=(
                    tuple(
                        ApplicationQA(
                            question=qa.question.strip(),
                            answer=qa.answer.strip(),
                            tags=tuple(t.strip() for t in qa.tags if t.strip()),
                            asked_at=qa.asked_at,
                        )
                        for qa in payload.application_qa
                    )
                    if payload.application_qa is not None
                    else UNSET
                ),
            )
        )
        return OpportunityDetailDTO.from_detail_view(view)

    @app.post(
        "/api/opportunities/{opportunity_id}/qa",
        status_code=201,
        response_model=OpportunityDetailDTO,
    )
    def add_opportunity_qa(
        opportunity_id: str,
        payload: ApplicationQADTO,
    ) -> OpportunityDetailDTO:
        view = add_qa_uc.execute(
            AddApplicationQACommand(
                opportunity_id=opportunity_id,
                question=payload.question,
                answer=payload.answer,
                tags=tuple(payload.tags),
                asked_at=payload.asked_at,
            )
        )
        return OpportunityDetailDTO.from_detail_view(view)

    @app.delete(
        "/api/opportunities/{opportunity_id}/qa/{qa_index}",
        response_model=OpportunityDetailDTO,
    )
    def delete_opportunity_qa(
        opportunity_id: str,
        qa_index: int,
    ) -> OpportunityDetailDTO:
        view = delete_qa_uc.execute(opportunity_id=opportunity_id, qa_index=qa_index)
        return OpportunityDetailDTO.from_detail_view(view)

    @app.get("/api/qa", response_model=ApplicationQASearchResponseDTO)
    def search_qa(
        q: str | None = Query(default=None),
        tag: str | None = Query(default=None),
        company: str | None = Query(default=None),
    ) -> ApplicationQASearchResponseDTO:
        return ApplicationQASearchResponseDTO.from_result(
            search_qa_uc.execute(q=q, tag=tag, company=company)
        )

    @app.get("/api/evidence", response_model=EvidenceListResponseDTO)
    def list_evidence(
        q: str | None = Query(default=None),
        tech: str | None = Query(default=None),
    ) -> EvidenceListResponseDTO:
        return EvidenceListResponseDTO.from_result(
            list_evidence_uc.execute(q=q, tech=tech)
        )

    @app.get("/api/insights", response_model=PipelineInsightsResponseDTO)
    def get_insights() -> PipelineInsightsResponseDTO:
        return PipelineInsightsResponseDTO.from_result(insights_uc.execute())

    return app
