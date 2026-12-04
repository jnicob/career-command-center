from __future__ import annotations

from typing import Protocol

from career_command_center.domain.opportunity import Opportunity


class OfferRepository(Protocol):
    def list_all(self) -> list[Opportunity]:
        ...

    def save_all(self, opportunities: list[Opportunity]) -> None:
        ...
