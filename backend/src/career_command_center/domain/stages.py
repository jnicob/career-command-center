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
    description_en: str
    description_es: str


_ORDERED_STAGE_DEFINITIONS: tuple[StageDefinition, ...] = (
    StageDefinition(
        Stage.SAVED,
        StageGroup.PRE_APPLY,
        "Saved",
        "Guardada",
        "bookmark",
        "slate",
        0,
        "Bookmarked or scored opportunity pending decision to apply.",
        "Oferta guardada o evaluada pendiente de decidir si aplicar.",
    ),
    StageDefinition(
        Stage.PREPARING,
        StageGroup.PRE_APPLY,
        "Preparing",
        "Preparando",
        "file-edit",
        "indigo",
        1,
        "Tailoring CV variant or screening answers before submitting.",
        "Adaptando variante de CV o respuestas antes de enviar la candidatura.",
    ),
    StageDefinition(
        Stage.APPLIED,
        StageGroup.WAITING,
        "Applied",
        "Aplicada",
        "send",
        "blue",
        2,
        "Application submitted and within normal response window (<=30 days).",
        "Candidatura enviada dentro del plazo normal de respuesta (<=30 días).",
    ),
    StageDefinition(
        Stage.VIEWED,
        StageGroup.WAITING,
        "CV Viewed",
        "CV visto / leído",
        "eye",
        "cyan",
        3,
        "Application or CV was viewed on the job board or ATS.",
        "La candidatura o el CV ha sido visto en el portal de empleo o ATS.",
    ),
    StageDefinition(
        Stage.GHOSTED,
        StageGroup.WAITING,
        "No Response (30d+)",
        "Sin respuesta (+30d)",
        "clock-alert",
        "amber",
        4,
        "More than 30 days with no activity or response from the company.",
        "Más de 30 días sin actividad ni respuesta por parte de la empresa.",
    ),
    StageDefinition(
        Stage.ON_HOLD,
        StageGroup.WAITING,
        "On Hold",
        "En pausa",
        "pause-circle",
        "purple",
        5,
        "Process temporarily paused with a planned follow-up date.",
        "Proceso pausado temporalmente con una fecha de seguimiento prevista.",
    ),
    StageDefinition(
        Stage.RECRUITER,
        StageGroup.ACTIVE,
        "Recruiter / Screening",
        "Recruiter / Screening",
        "phone",
        "teal",
        6,
        "Direct outreach or initial screening call with HR / recruiter.",
        "Contacto directo o llamada inicial de screening con RR. HH. / recruiter.",
    ),
    StageDefinition(
        Stage.TECHNICAL,
        StageGroup.ACTIVE,
        "Technical / Challenge",
        "Técnica / Prueba",
        "code",
        "emerald",
        7,
        "Technical interview, live coding session, or take-home challenge.",
        "Entrevista técnica, live coding o prueba técnica para casa.",
    ),
    StageDefinition(
        Stage.ARCHITECTURE,
        StageGroup.ACTIVE,
        "Architecture / Manager",
        "Arquitectura / Manager",
        "layers",
        "green",
        8,
        "System design discussion or Hiring Manager / Tech Lead round.",
        "Entrevista de diseño de sistemas o con Hiring Manager / Tech Lead.",
    ),
    StageDefinition(
        Stage.FINAL,
        StageGroup.ACTIVE,
        "Final / Cultural",
        "Final / Cultural",
        "award",
        "lime",
        9,
        "Final team fit, leadership interview, or terms alignment.",
        "Ronda final de encaje cultural, liderazgo o alineación de condiciones.",
    ),
    StageDefinition(
        Stage.OFFER,
        StageGroup.ACTIVE,
        "Offer Received",
        "Oferta recibida",
        "sparkles",
        "yellow",
        10,
        "Formal compensation proposal received or under negotiation.",
        "Propuesta formal de compensación recibida o en negociación.",
    ),
    StageDefinition(
        Stage.ACCEPTED,
        StageGroup.CLOSED,
        "Accepted",
        "Aceptada",
        "check-circle-2",
        "green",
        11,
        "Offer accepted and signed.",
        "Oferta aceptada y firmada.",
    ),
    StageDefinition(
        Stage.REJECTED,
        StageGroup.CLOSED,
        "Rejected",
        "Rechazada",
        "x-circle",
        "rose",
        12,
        "Closed by company — record rejection reason and learnings.",
        "Descartada por la empresa — registra motivo y aprendizajes.",
    ),
    StageDefinition(
        Stage.WITHDRAWN,
        StageGroup.CLOSED,
        "Withdrawn",
        "Retirada por mí",
        "undo-2",
        "orange",
        13,
        "Candidate withdrew from the process or skipped before applying.",
        "Retirada voluntariamente o descartada antes de aplicar.",
    ),
    StageDefinition(
        Stage.CLOSED,
        StageGroup.CLOSED,
        "Role Closed",
        "Vacante cerrada",
        "archive",
        "zinc",
        14,
        "Position filled or cancelled by the company without interview.",
        "Vacante cubierta o cancelada por la empresa sin entrevista.",
    ),
)

STAGE_CATALOG: dict[Stage, StageDefinition] = {
    definition.code: definition for definition in _ORDERED_STAGE_DEFINITIONS
}


def list_stage_definitions() -> tuple[StageDefinition, ...]:
    return _ORDERED_STAGE_DEFINITIONS


def stage_group_for(stage: Stage) -> StageGroup:
    return STAGE_CATALOG[stage].group
