from __future__ import annotations

import logging
from pathlib import Path
from typing import Any

import yaml

from career_command_center.domain.evidence import EvidenceClaim, StarStory

logger = logging.getLogger(__name__)


def _as_str_tuple(value: Any) -> tuple[str, ...]:
    if isinstance(value, list):
        return tuple(str(item).strip() for item in value if item is not None and str(item).strip())
    if isinstance(value, str) and value.strip():
        return (value.strip(),)
    return ()


def _parse_star(raw: Any) -> StarStory | None:
    if not isinstance(raw, dict):
        return None
    situation = str(raw.get("situation") or "").strip()
    task = str(raw.get("task") or "").strip()
    action = str(raw.get("action") or "").strip()
    result = str(raw.get("result") or "").strip()
    if not any((situation, task, action, result)):
        return None
    return StarStory(
        situation=situation,
        task=task,
        action=action,
        result=result,
    )


class InMemoryEvidenceRepository:
    def __init__(self, claims: list[EvidenceClaim] | None = None) -> None:
        self._claims = list(claims or [])

    def list_claims(self) -> list[EvidenceClaim]:
        return list(self._claims)


class YamlEvidenceRepository:
    def __init__(self, data_dir: Path) -> None:
        self._path = data_dir / "master-cv" / "evidence-bank.yaml"

    def list_claims(self) -> list[EvidenceClaim]:
        if not self._path.is_file():
            return []
        try:
            parsed = yaml.safe_load(self._path.read_text(encoding="utf-8"))
        except (OSError, yaml.YAMLError):
            logger.warning("Could not parse optional evidence-bank.yaml")
            return []

        if not isinstance(parsed, dict):
            return []
        raw_claims = parsed.get("claims")
        if not isinstance(raw_claims, list):
            return []

        claims: list[EvidenceClaim] = []
        for idx, item in enumerate(raw_claims):
            if not isinstance(item, dict):
                continue
            claim_text = str(item.get("claim") or "").strip()
            if not claim_text:
                continue
            claims.append(
                EvidenceClaim(
                    id=str(item.get("id") or f"claim-{idx}"),
                    claim=claim_text,
                    result=str(item["result"]).strip() if item.get("result") is not None else None,
                    technologies=_as_str_tuple(item.get("technologies")),
                    classification=str(item.get("classification") or "").strip(),
                    experience_id=(
                        str(item["experience_id"]) if item.get("experience_id") is not None else None
                    ),
                    notes=str(item["notes"]).strip() if item.get("notes") is not None else None,
                    star_en=_parse_star(item.get("star_en")),
                    star_es=_parse_star(item.get("star_es")),
                )
            )
        return claims
