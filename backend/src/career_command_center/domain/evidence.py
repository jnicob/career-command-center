from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class EvidenceClaim:
    id: str
    claim: str
    result: str | None = None
    technologies: tuple[str, ...] = ()
    classification: str = ""
    experience_id: str | None = None
    notes: str | None = None
