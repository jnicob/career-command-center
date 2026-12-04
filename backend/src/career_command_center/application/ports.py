from __future__ import annotations

from collections.abc import Callable
from typing import Protocol, TypeVar

from career_command_center.domain.evidence import EvidenceClaim
from career_command_center.domain.opportunity import Opportunity

T = TypeVar("T")


class OfferRepository(Protocol):
    def list_all(self) -> list[Opportunity]:
        ...

    def save_all(self, opportunities: list[Opportunity]) -> None:
        ...

    def mutate(
        self,
        mutator: Callable[[list[Opportunity]], tuple[list[Opportunity], T]],
    ) -> T:
        ...


class EvidenceRepository(Protocol):
    def list_claims(self) -> list[EvidenceClaim]:
        ...
