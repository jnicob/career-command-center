from __future__ import annotations


class DomainError(Exception):
    """Base error for domain and boundary contract failures."""

    def __init__(self, code: str, message: str, *, details: list[dict[str, str]] | None = None) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.details = details or []


class InvalidPaginationError(DomainError):
    def __init__(self, message: str, *, field: str, issue: str) -> None:
        super().__init__(
            code="invalid_pagination",
            message=message,
            details=[{"field": field, "issue": issue}],
        )


class TrackerNotFoundError(DomainError):
    def __init__(self, message: str = "Application tracker file was not found.") -> None:
        super().__init__(code="tracker_not_found", message=message)


class InvalidTrackerDataError(DomainError):
    def __init__(self, message: str, *, details: list[dict[str, str]] | None = None) -> None:
        super().__init__(code="invalid_tracker_data", message=message, details=details)


class StorageIOError(DomainError):
    def __init__(self, message: str = "Failed to read or write tracker storage.") -> None:
        super().__init__(code="storage_io_error", message=message)


class OpportunityNotFoundError(DomainError):
    def __init__(self, opportunity_id: str) -> None:
        super().__init__(
            code="opportunity_not_found",
            message=f"Opportunity '{opportunity_id}' was not found.",
            details=[{"field": "opportunity_id", "issue": "not_found"}],
        )


class DuplicateOpportunityError(DomainError):
    def __init__(self, dedupe_key: str) -> None:
        super().__init__(
            code="duplicate_opportunity",
            message="An opportunity with the same dedupe_key already exists.",
            details=[{"field": "dedupe_key", "issue": "duplicate"}],
        )
