from __future__ import annotations

from collections.abc import Callable
from datetime import date

from fastapi import FastAPI, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from career_command_center.application.ports import OfferRepository
from career_command_center.application.use_cases import (
    DEFAULT_PAGE_LIMIT,
    GetStageCatalogUseCase,
    ListOpportunitiesUseCase,
    ListRemindersUseCase,
    MarkStaleAsGhostedUseCase,
    OpportunityFilters,
    SortDirection,
    SortField,
    TransitionStageCommand,
    TransitionStageUseCase,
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
from career_command_center.domain.stages import Stage, StageGroup
from career_command_center.infrastructure.api.schemas import (
    HealthResponseDTO,
    MarkStaleGhostedRequestDTO,
    MarkStaleGhostedResponseDTO,
    OpportunityListResponseDTO,
    OpportunitySummaryDTO,
    ReminderListResponseDTO,
    StageCatalogResponseDTO,
    StageDefinitionDTO,
    StageTransitionRequestDTO,
)
from career_command_center.infrastructure.config import Settings, load_settings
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
    today_provider: Callable[[], date] = date.today,
) -> FastAPI:
    resolved_settings = settings or load_settings()
    resolved_repo: OfferRepository = repo or YamlOfferRepository(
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
            comment=payload.comment,
        )
        return MarkStaleGhostedResponseDTO(
            updated_ids=list(updated_ids),
            updated_count=len(updated_ids),
        )

    @app.get("/api/reminders", response_model=ReminderListResponseDTO)
    def get_reminders() -> ReminderListResponseDTO:
        return ReminderListResponseDTO.from_result(list_reminders_uc.execute())

    return app
