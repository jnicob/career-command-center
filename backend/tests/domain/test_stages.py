from __future__ import annotations

import ast
from pathlib import Path

from career_command_center.domain.stages import (
    STAGE_CATALOG,
    Stage,
    StageGroup,
    list_stage_definitions,
    stage_group_for,
)


def test_stage_catalog_contains_all_15_official_stages_in_funnel_order() -> None:
    definitions = list_stage_definitions()
    assert len(definitions) == 15
    assert [d.code for d in definitions] == [
        Stage.SAVED,
        Stage.PREPARING,
        Stage.APPLIED,
        Stage.VIEWED,
        Stage.GHOSTED,
        Stage.ON_HOLD,
        Stage.RECRUITER,
        Stage.TECHNICAL,
        Stage.ARCHITECTURE,
        Stage.FINAL,
        Stage.OFFER,
        Stage.ACCEPTED,
        Stage.REJECTED,
        Stage.WITHDRAWN,
        Stage.CLOSED,
    ]
    assert [d.order for d in definitions] == list(range(15))


def test_stage_catalog_matches_requirements_icons_colors_and_bilingual_labels() -> None:
    expected = {
        Stage.SAVED: ("Saved", "Guardada", StageGroup.PRE_APPLY, "bookmark", "slate"),
        Stage.PREPARING: ("Preparing", "Preparando", StageGroup.PRE_APPLY, "file-edit", "indigo"),
        Stage.APPLIED: ("Applied", "Aplicada", StageGroup.WAITING, "send", "blue"),
        Stage.VIEWED: ("CV Viewed", "CV visto / leído", StageGroup.WAITING, "eye", "cyan"),
        Stage.GHOSTED: ("No Response (30d+)", "Sin respuesta (+30d)", StageGroup.WAITING, "clock-alert", "amber"),
        Stage.ON_HOLD: ("On Hold", "En pausa", StageGroup.WAITING, "pause-circle", "purple"),
        Stage.RECRUITER: ("Recruiter / Screening", "Recruiter / Screening", StageGroup.ACTIVE, "phone", "teal"),
        Stage.TECHNICAL: ("Technical / Challenge", "Técnica / Prueba", StageGroup.ACTIVE, "code", "emerald"),
        Stage.ARCHITECTURE: ("Architecture / Manager", "Arquitectura / Manager", StageGroup.ACTIVE, "layers", "green"),
        Stage.FINAL: ("Final / Cultural", "Final / Cultural", StageGroup.ACTIVE, "award", "lime"),
        Stage.OFFER: ("Offer Received", "Oferta recibida", StageGroup.ACTIVE, "sparkles", "yellow"),
        Stage.ACCEPTED: ("Accepted", "Aceptada", StageGroup.CLOSED, "check-circle-2", "green"),
        Stage.REJECTED: ("Rejected", "Rechazada", StageGroup.CLOSED, "x-circle", "rose"),
        Stage.WITHDRAWN: ("Withdrawn", "Retirada por mí", StageGroup.CLOSED, "undo-2", "orange"),
        Stage.CLOSED: ("Role Closed", "Vacante cerrada", StageGroup.CLOSED, "archive", "zinc"),
    }
    for stage, (label_en, label_es, group, icon, color) in expected.items():
        definition = STAGE_CATALOG[stage]
        assert definition.label_en == label_en
        assert definition.label_es == label_es
        assert definition.group == group
        assert definition.icon == icon
        assert definition.color == color
        assert definition.description_en.strip() != ""
        assert definition.description_es.strip() != ""
        assert stage_group_for(stage) == group


def test_domain_layer_has_zero_framework_or_yaml_imports() -> None:
    domain_dir = Path(__file__).resolve().parents[2] / "src" / "career_command_center" / "domain"
    forbidden = {"fastapi", "pydantic", "yaml", "starlette", "uvicorn"}
    for py_file in domain_dir.glob("*.py"):
        tree = ast.parse(py_file.read_text(encoding="utf-8"))
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                for alias in node.names:
                    assert alias.name.split(".")[0] not in forbidden
            elif isinstance(node, ast.ImportFrom) and node.module:
                assert node.module.split(".")[0] not in forbidden
