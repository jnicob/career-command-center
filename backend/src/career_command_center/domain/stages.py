from __future__ import annotations

from dataclasses import dataclass
from enum import Enum


class StageGroup(str, Enum):
    PRE_APPLY = "pre_apply"
    WAITING = "waiting"
    ACTIVE = "active"
    CLOSED = "closed"


class Stage(str, Enum):
    SAVED = "saved"
    PREPARING = "preparing"
    APPLIED = "applied"
    VIEWED = "viewed"
    GHOSTED = "ghosted"
    ON_HOLD = "on_hold"
    RECRUITER = "recruiter"
    TECHNICAL = "technical"
    ARCHITECTURE = "architecture"
    FINAL = "final"
    OFFER = "offer"
    ACCEPTED = "accepted"
    REJECTED = "rejected"
    WITHDRAWN = "withdrawn"
    CLOSED = "closed"


@dataclass(frozen=True, slots=True)
class StageDefinition:
    code: Stage
    group: StageGroup
    label_en: str
    label_es: str
    icon: str
    color: str
    order: int


_ORDERED_STAGE_DEFINITIONS: tuple[StageDefinition, ...] = (
    StageDefinition(Stage.SAVED, StageGroup.PRE_APPLY, "Saved", "Guardada", "bookmark", "slate", 0),
    StageDefinition(Stage.PREPARING, StageGroup.PRE_APPLY, "Preparing", "Preparando", "file-edit", "indigo", 1),
    StageDefinition(Stage.APPLIED, StageGroup.WAITING, "Applied", "Aplicada", "send", "blue", 2),
    StageDefinition(Stage.VIEWED, StageGroup.WAITING, "CV Viewed", "CV visto / leído", "eye", "cyan", 3),
    StageDefinition(Stage.GHOSTED, StageGroup.WAITING, "No Response (30d+)", "Sin respuesta (+30d)", "clock-alert", "amber", 4),
    StageDefinition(Stage.ON_HOLD, StageGroup.WAITING, "On Hold", "En pausa", "pause-circle", "purple", 5),
    StageDefinition(Stage.RECRUITER, StageGroup.ACTIVE, "Recruiter / Screening", "Recruiter / Screening", "phone", "teal", 6),
    StageDefinition(Stage.TECHNICAL, StageGroup.ACTIVE, "Technical / Challenge", "Técnica / Prueba", "code", "emerald", 7),
    StageDefinition(Stage.ARCHITECTURE, StageGroup.ACTIVE, "Architecture / Manager", "Arquitectura / Manager", "layers", "green", 8),
    StageDefinition(Stage.FINAL, StageGroup.ACTIVE, "Final / Cultural", "Final / Cultural", "award", "lime", 9),
    StageDefinition(Stage.OFFER, StageGroup.ACTIVE, "Offer Received", "Oferta recibida", "sparkles", "yellow", 10),
    StageDefinition(Stage.ACCEPTED, StageGroup.CLOSED, "Accepted", "Aceptada", "check-circle-2", "green", 11),
    StageDefinition(Stage.REJECTED, StageGroup.CLOSED, "Rejected", "Rechazada", "x-circle", "rose", 12),
    StageDefinition(Stage.WITHDRAWN, StageGroup.CLOSED, "Withdrawn", "Retirada por mí", "undo-2", "orange", 13),
    StageDefinition(Stage.CLOSED, StageGroup.CLOSED, "Role Closed", "Vacante cerrada", "archive", "zinc", 14),
)

STAGE_CATALOG: dict[Stage, StageDefinition] = {
    definition.code: definition for definition in _ORDERED_STAGE_DEFINITIONS
}


def list_stage_definitions() -> tuple[StageDefinition, ...]:
    return _ORDERED_STAGE_DEFINITIONS


def stage_group_for(stage: Stage) -> StageGroup:
    return STAGE_CATALOG[stage].group
