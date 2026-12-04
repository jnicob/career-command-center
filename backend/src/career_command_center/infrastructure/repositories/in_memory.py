from __future__ import annotations

from collections.abc import Callable, Iterable
from typing import TypeVar

from career_command_center.domain.opportunity import Opportunity

T = TypeVar("T")


class InMemoryOfferRepository:
    def __init__(self, opportunities: Iterable[Opportunity] = ()) -> None:
        self._opportunities: list[Opportunity] = list(opportunities)

    def list_all(self) -> list[Opportunity]:
        return list(self._opportunities)

    def save_all(self, opportunities: list[Opportunity]) -> None:
        self._opportunities = list(opportunities)

    def mutate(
        self,
        mutator: Callable[[list[Opportunity]], tuple[list[Opportunity], T]],
    ) -> T:
        updated, result = mutator(list(self._opportunities))
        self._opportunities = list(updated)
        return result
