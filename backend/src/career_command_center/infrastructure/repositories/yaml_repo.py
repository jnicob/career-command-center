from __future__ import annotations

import fcntl
import logging
import os
import tempfile
from collections.abc import Callable, Iterator
from contextlib import contextmanager
from datetime import UTC, date, datetime
from pathlib import Path
from typing import Any, TypeVar

import yaml

T = TypeVar("T")

from career_command_center.domain.errors import (
    InvalidTrackerDataError,
    StorageIOError,
    TrackerNotFoundError,
)
from career_command_center.domain.opportunity import (
    ApplicationQA,
    Contact,
    HistoryEntry,
    Opportunity,
    Salary,
    Score,
)
from career_command_center.domain.stages import Stage

logger = logging.getLogger(__name__)


def _parse_date(value: Any, *, field: str, allow_none: bool) -> date | None:
    if value is None or value == "":
        if allow_none:
            return None
        raise InvalidTrackerDataError(
            f"Missing required date field '{field}'.",
            details=[{"field": field, "issue": "required"}],
        )
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    if isinstance(value, str):
        try:
            return date.fromisoformat(value[:10])
        except ValueError as exc:
            raise InvalidTrackerDataError(
                f"Invalid ISO date for field '{field}'.",
                details=[{"field": field, "issue": "invalid_date"}],
            ) from exc
    raise InvalidTrackerDataError(
        f"Unsupported date type for field '{field}'.",
        details=[{"field": field, "issue": "invalid_type"}],
    )


def _parse_stage(value: Any, *, field: str, allow_none: bool = False) -> Stage | None:
    if value is None or value == "":
        if allow_none:
            return None
        raise InvalidTrackerDataError(
            f"Missing required stage field '{field}'.",
            details=[{"field": field, "issue": "required"}],
        )
    if not isinstance(value, str):
        raise InvalidTrackerDataError(
            f"Invalid stage type for field '{field}'.",
            details=[{"field": field, "issue": "invalid_type"}],
        )
    try:
        return Stage(value)
    except ValueError as exc:
        raise InvalidTrackerDataError(
            "Unknown stage value in tracker.",
            details=[{"field": field, "issue": "unknown_stage"}],
        ) from exc


def _parse_optional_number(value: Any, *, field: str) -> int | float | None:
    if value is None:
        return None
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise InvalidTrackerDataError(
            f"Field '{field}' must be numeric.",
            details=[{"field": field, "issue": "invalid_number"}],
        )
    return value


def _as_str_tuple(value: Any) -> tuple[str, ...]:
    if value is None:
        return ()
    if isinstance(value, str):
        return (value,) if value else ()
    if isinstance(value, list):
        return tuple(str(item) for item in value if item is not None)
    return ()


def _parse_salary(raw: Any) -> Salary | None:
    if raw is None:
        return None
    if not isinstance(raw, dict):
        raise InvalidTrackerDataError(
            "Invalid salary object in tracker.",
            details=[{"field": "salary", "issue": "invalid_type"}],
        )
    return Salary(
        min=_parse_optional_number(raw.get("min"), field="salary.min"),
        max=_parse_optional_number(raw.get("max"), field="salary.max"),
        currency=raw.get("currency"),
        period=raw.get("period"),
        source_text=raw.get("source_text"),
    )


def _parse_score(raw: Any) -> Score | None:
    if raw is None:
        return None
    if not isinstance(raw, dict):
        raise InvalidTrackerDataError(
            "Invalid score object in tracker.",
            details=[{"field": "score", "issue": "invalid_type"}],
        )
    return Score(
        total=_parse_optional_number(raw.get("total"), field="score.total"),
        experience=_parse_optional_number(raw.get("experience"), field="score.experience"),
        stack=_parse_optional_number(raw.get("stack"), field="score.stack"),
        seniority=_parse_optional_number(raw.get("seniority"), field="score.seniority"),
        conditions=_parse_optional_number(raw.get("conditions"), field="score.conditions"),
        strategic_interest=_parse_optional_number(
            raw.get("strategic_interest"), field="score.strategic_interest"
        ),
        scored_at=str(raw["scored_at"]) if raw.get("scored_at") is not None else None,
    )


def _parse_contacts(raw: Any) -> tuple[Contact, ...]:
    if not raw:
        return ()
    if not isinstance(raw, list):
        raise InvalidTrackerDataError(
            "Invalid contacts list in tracker.",
            details=[{"field": "contacts", "issue": "invalid_type"}],
        )
    contacts: list[Contact] = []
    for item in raw:
        if not isinstance(item, dict):
            continue
        contacts.append(
            Contact(
                name=str(item.get("name") or ""),
                role=str(item["role"]) if item.get("role") is not None else None,
                email=str(item["email"]) if item.get("email") is not None else None,
                channel=str(item["channel"]) if item.get("channel") is not None else None,
            )
        )
    return tuple(contacts)


def _parse_application_qa(raw: Any) -> tuple[ApplicationQA, ...]:
    if not raw:
        return ()
    if not isinstance(raw, list):
        raise InvalidTrackerDataError(
            "Invalid application_qa list in tracker.",
            details=[{"field": "application_qa", "issue": "invalid_type"}],
        )
    entries: list[ApplicationQA] = []
    for item in raw:
        if not isinstance(item, dict):
            continue
        entries.append(
            ApplicationQA(
                question=str(item.get("question") or ""),
                answer=str(item.get("answer") or ""),
                tags=_as_str_tuple(item.get("tags")),
                asked_at=str(item["asked_at"]) if item.get("asked_at") is not None else None,
            )
        )
    return tuple(entries)


def _parse_history(raw: Any) -> tuple[HistoryEntry, ...]:
    if not raw:
        return ()
    if not isinstance(raw, list):
        raise InvalidTrackerDataError(
            "Invalid history list in tracker.",
            details=[{"field": "history", "issue": "invalid_type"}],
        )
    entries: list[HistoryEntry] = []
    for item in raw:
        if not isinstance(item, dict):
            continue
        to_stage = _parse_stage(item.get("to_stage"), field="history.to_stage")
        assert to_stage is not None
        entries.append(
            HistoryEntry(
                at=str(item.get("at") or ""),
                from_stage=_parse_stage(
                    item.get("from_stage"), field="history.from_stage", allow_none=True
                ),
                to_stage=to_stage,
                event=str(item.get("event") or ""),
                comment=str(item["comment"]) if item.get("comment") is not None else None,
                source=str(item["source"]) if item.get("source") is not None else None,
            )
        )
    return tuple(entries)


def _parse_opportunity(raw: Any, index: int) -> Opportunity:
    if not isinstance(raw, dict):
        raise InvalidTrackerDataError(
            f"Opportunity entry at index {index} must be a mapping.",
            details=[{"field": f"opportunities[{index}]", "issue": "invalid_type"}],
        )

    for required_field in ("id", "company", "role", "stage", "last_activity_at"):
        if raw.get(required_field) in (None, ""):
            raise InvalidTrackerDataError(
                f"Opportunity at index {index} is missing required field '{required_field}'.",
                details=[{"field": f"opportunities[{index}].{required_field}", "issue": "required"}],
            )

    stage = _parse_stage(raw.get("stage"), field=f"opportunities[{index}].stage")
    assert stage is not None
    last_activity_at = _parse_date(
        raw.get("last_activity_at"),
        field=f"opportunities[{index}].last_activity_at",
        allow_none=False,
    )
    assert last_activity_at is not None

    sheet_rows_raw = raw.get("sheet_rows")
    sheet_rows: tuple[int | str, ...] = (
        tuple(sheet_rows_raw) if isinstance(sheet_rows_raw, list) else ()
    )

    return Opportunity(
        id=str(raw["id"]),
        dedupe_key=str(raw.get("dedupe_key") or raw["id"]),
        company=str(raw["company"]),
        role=str(raw["role"]),
        stage=stage,
        profile_focus=str(raw.get("profile_focus") or ""),
        cv_variant=str(raw.get("cv_variant") or ""),
        location=str(raw.get("location") or ""),
        work_mode=str(raw.get("work_mode") or ""),
        employment_type=str(raw.get("employment_type") or ""),
        language=_as_str_tuple(raw.get("language")),
        salary=_parse_salary(raw.get("salary")),
        official_url=str(raw["official_url"]) if raw.get("official_url") is not None else None,
        source_urls=_as_str_tuple(raw.get("source_urls")),
        company_url=str(raw["company_url"]) if raw.get("company_url") is not None else None,
        source=str(raw.get("source") or ""),
        sheet_rows=sheet_rows,
        applied_at=_parse_date(
            raw.get("applied_at"),
            field=f"opportunities[{index}].applied_at",
            allow_none=True,
        ),
        last_activity_at=last_activity_at,
        score=_parse_score(raw.get("score")),
        company_summary=(
            str(raw["company_summary"]) if raw.get("company_summary") is not None else None
        ),
        contacts=_parse_contacts(raw.get("contacts")),
        application_qa=_parse_application_qa(raw.get("application_qa")),
        rejection_reason=(
            str(raw["rejection_reason"]) if raw.get("rejection_reason") is not None else None
        ),
        learnings=str(raw["learnings"]) if raw.get("learnings") is not None else None,
        next_action=str(raw["next_action"]) if raw.get("next_action") is not None else None,
        next_action_due=_parse_date(
            raw.get("next_action_due"),
            field=f"opportunities[{index}].next_action_due",
            allow_none=True,
        ),
        history=_parse_history(raw.get("history")),
        private_notes=(
            str(raw["private_notes"]) if raw.get("private_notes") is not None else None
        ),
    )


def _serialize_opportunity(opp: Opportunity) -> dict[str, Any]:
    return {
        "id": opp.id,
        "dedupe_key": opp.dedupe_key,
        "company": opp.company,
        "role": opp.role,
        "profile_focus": opp.profile_focus,
        "cv_variant": opp.cv_variant,
        "location": opp.location,
        "work_mode": opp.work_mode,
        "employment_type": opp.employment_type,
        "language": list(opp.language),
        "salary": (
            {
                "min": opp.salary.min,
                "max": opp.salary.max,
                "currency": opp.salary.currency,
                "period": opp.salary.period,
                "source_text": opp.salary.source_text,
            }
            if opp.salary is not None
            else None
        ),
        "official_url": opp.official_url,
        "source_urls": list(opp.source_urls),
        "company_url": opp.company_url,
        "source": opp.source,
        "sheet_rows": list(opp.sheet_rows),
        "applied_at": opp.applied_at.isoformat() if opp.applied_at is not None else None,
        "last_activity_at": opp.last_activity_at.isoformat(),
        "stage": opp.stage.value,
        "bucket": opp.stage_group.value,
        "score": (
            {
                "total": opp.score.total,
                "experience": opp.score.experience,
                "stack": opp.score.stack,
                "seniority": opp.score.seniority,
                "conditions": opp.score.conditions,
                "strategic_interest": opp.score.strategic_interest,
                "scored_at": opp.score.scored_at,
            }
            if opp.score is not None
            else None
        ),
        "company_summary": opp.company_summary,
        "contacts": [
            {
                "name": c.name,
                "role": c.role,
                "email": c.email,
                "channel": c.channel,
            }
            for c in opp.contacts
        ],
        "application_qa": [
            {
                "question": qa.question,
                "answer": qa.answer,
                "tags": list(qa.tags),
                "asked_at": qa.asked_at,
            }
            for qa in opp.application_qa
        ],
        "rejection_reason": opp.rejection_reason,
        "learnings": opp.learnings,
        "next_action": opp.next_action,
        "next_action_due": (
            opp.next_action_due.isoformat() if opp.next_action_due is not None else None
        ),
        "history": [
            {
                "at": h.at,
                "from_stage": h.from_stage.value if h.from_stage is not None else None,
                "to_stage": h.to_stage.value,
                "event": h.event,
                "comment": h.comment,
                "source": h.source,
            }
            for h in opp.history
        ],
        "private_notes": opp.private_notes,
    }


class YamlOfferRepository:
    def __init__(self, data_dir: Path) -> None:
        self._data_dir = data_dir
        self._tracker_path = data_dir / "applications" / "tracker.yaml"
        self._lock_path = data_dir / "applications" / ".tracker.yaml.lock"

    @contextmanager
    def _file_lock(self, *, exclusive: bool) -> Iterator[None]:
        self._lock_path.parent.mkdir(parents=True, exist_ok=True)
        mode = fcntl.LOCK_EX if exclusive else fcntl.LOCK_SH
        with self._lock_path.open("a+", encoding="utf-8") as lock_file:
            fcntl.flock(lock_file.fileno(), mode)
            try:
                yield
            finally:
                fcntl.flock(lock_file.fileno(), fcntl.LOCK_UN)

    def _read_raw_document(self) -> dict[str, Any]:
        if not self._tracker_path.is_file():
            logger.warning("Tracker file missing in configured CAREER_DATA_DIR")
            raise TrackerNotFoundError()
        try:
            content = self._tracker_path.read_text(encoding="utf-8")
        except OSError as exc:
            logger.exception("Failed to read tracker file")
            raise StorageIOError("Failed to read tracker file.") from exc

        try:
            parsed = yaml.safe_load(content)
        except yaml.YAMLError as exc:
            logger.warning("Malformed YAML syntax in tracker file")
            raise InvalidTrackerDataError(
                "Tracker file contains malformed YAML syntax.",
                details=[{"field": "tracker.yaml", "issue": "malformed_yaml"}],
            ) from exc

        if not isinstance(parsed, dict):
            raise InvalidTrackerDataError(
                "Tracker root document must be a YAML mapping.",
                details=[{"field": "tracker.yaml", "issue": "invalid_root"}],
            )
        return parsed

    def _parse_opportunities_list(self, doc: dict[str, Any]) -> list[Opportunity]:
        raw_opps = doc.get("opportunities")
        if raw_opps is None:
            return []
        if not isinstance(raw_opps, list):
            raise InvalidTrackerDataError(
                "Field 'opportunities' must be a list.",
                details=[{"field": "opportunities", "issue": "invalid_type"}],
            )
        parsed: list[Opportunity] = []
        seen_ids: set[str] = set()
        for idx, item in enumerate(raw_opps):
            opp = _parse_opportunity(item, idx)
            if opp.id in seen_ids:
                raise InvalidTrackerDataError(
                    "Duplicate opportunity identifier found in tracker.",
                    details=[{"field": f"opportunities[{idx}].id", "issue": "duplicate_id"}],
                )
            seen_ids.add(opp.id)
            parsed.append(opp)
        return parsed

    def list_all(self) -> list[Opportunity]:
        if not self._tracker_path.is_file():
            logger.warning("Tracker file missing in configured CAREER_DATA_DIR")
            raise TrackerNotFoundError()

        if self._lock_path.is_file():
            with self._file_lock(exclusive=False):
                doc = self._read_raw_document()
        else:
            doc = self._read_raw_document()

        return self._parse_opportunities_list(doc)

    def _write_document_locked(
        self, existing_doc: dict[str, Any], opportunities: list[Opportunity]
    ) -> None:
        existing_raw_by_id: dict[str, dict[str, Any]] = {}
        raw_existing_opps = existing_doc.get("opportunities")
        if isinstance(raw_existing_opps, list):
            for entry in raw_existing_opps:
                if isinstance(entry, dict) and entry.get("id") not in (None, ""):
                    existing_raw_by_id[str(entry["id"])] = entry

        merged_opportunities: list[dict[str, Any]] = []
        for opp in opportunities:
            serialized = _serialize_opportunity(opp)
            original = existing_raw_by_id.get(opp.id)
            if original is not None:
                merged = dict(original)
                merged.update(serialized)
                merged_opportunities.append(merged)
            else:
                merged_opportunities.append(serialized)

        document: dict[str, Any] = dict(existing_doc)
        document.setdefault("schema_version", 2)
        document["updated_at"] = datetime.now(tz=UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
        document["opportunities"] = merged_opportunities

        serialized_yaml = yaml.safe_dump(
            document,
            sort_keys=False,
            allow_unicode=True,
            width=120,
        )

        tmp_path: Path | None = None
        try:
            with tempfile.NamedTemporaryFile(
                mode="w",
                encoding="utf-8",
                dir=self._tracker_path.parent,
                prefix=".tracker.",
                suffix=".tmp",
                delete=False,
            ) as tmp_file:
                tmp_path = Path(tmp_file.name)
                tmp_file.write(serialized_yaml)
                tmp_file.flush()
                os.fsync(tmp_file.fileno())
            os.replace(tmp_path, self._tracker_path)
        except OSError as exc:
            logger.exception("Failed to write tracker file atomically")
            if tmp_path is not None and tmp_path.exists():
                tmp_path.unlink(missing_ok=True)
            raise StorageIOError("Failed to persist tracker file.") from exc

    def save_all(self, opportunities: list[Opportunity]) -> None:
        self._tracker_path.parent.mkdir(parents=True, exist_ok=True)
        with self._file_lock(exclusive=True):
            existing_doc: dict[str, Any] = {}
            if self._tracker_path.is_file():
                existing_doc = self._read_raw_document()
            self._write_document_locked(existing_doc, opportunities)

    def mutate(
        self,
        mutator: Callable[[list[Opportunity]], tuple[list[Opportunity], T]],
    ) -> T:
        self._tracker_path.parent.mkdir(parents=True, exist_ok=True)
        with self._file_lock(exclusive=True):
            existing_doc = self._read_raw_document()
            current = self._parse_opportunities_list(existing_doc)
            updated, result = mutator(current)
            self._write_document_locked(existing_doc, updated)
            return result
