from __future__ import annotations

from collections.abc import Iterable

from career_command_center.domain.opportunity import Opportunity


class InMemoryOfferRepository:
    def __init__(self, opportunities: Iterable[Opportunity] = ()) -> None:
        self._opportunities: list[Opportunity] = list(opportunities)

    def list_all(self) -> list[Opportunity]:
        return list(self._opportunities)

    def save_all(self, opportunities: list[Opportunity]) -> None:
        self._opportunities = list(opportunities)
