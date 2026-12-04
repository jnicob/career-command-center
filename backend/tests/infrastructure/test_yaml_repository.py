from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path

import pytest
import yaml

from career_command_center.domain.errors import (
    InvalidTrackerDataError,
    StorageIOError,
    TrackerNotFoundError,
)
from career_command_center.domain.opportunity import Opportunity
from career_command_center.domain.stages import Stage, StageGroup
from career_command_center.infrastructure.repositories.yaml_repo import YamlOfferRepository
from tests.factories import make_opportunity

SAMPLE_DATA_DIR = Path(__file__).resolve().parents[3] / "data" / "sample"


def test_yaml_repository_loads_sample_dataset() -> None:
    repo = YamlOfferRepository(data_dir=SAMPLE_DATA_DIR)
    opportunities = repo.list_all()

    assert len(opportunities) == 2
    first = opportunities[0]
    assert first.id == "2026-12-01-acme-health-interoperability-engineer"
    assert first.company == "Acme Health Tech"
    assert first.stage == Stage.TECHNICAL
    assert first.stage_group == StageGroup.ACTIVE
    assert first.applied_at == date(2026, 12, 1)
    assert first.last_activity_at == date(2026, 12, 2)
    assert first.salary is not None
    assert first.salary.min == 50000
    assert first.score is not None
    assert first.score.total == 88
    assert len(first.contacts) == 1
    assert len(first.application_qa) == 1
    assert len(first.history) == 2


def test_yaml_repository_handles_nullable_applied_at_and_score(tmp_path: Path) -> None:
    tracker_path = tmp_path / "applications" / "tracker.yaml"
    tracker_path.parent.mkdir(parents=True)
    tracker_path.write_text(
        yaml.safe_dump(
            {
                "schema_version": 2,
                "opportunities": [
                    {
                        "id": "2026-12-03-saved-role",
                        "dedupe_key": "saved::role::2026-12-03",
                        "company": "Beta Labs",
                        "role": "Staff Engineer",
                        "stage": "saved",
                        "bucket": "pre_apply",
                        "applied_at": None,
                        "last_activity_at": "2026-12-03",
                        "score": None,
                        "salary": None,
                    }
                ],
            }
        ),
        encoding="utf-8",
    )

    repo = YamlOfferRepository(data_dir=tmp_path)
    opportunities = repo.list_all()

    assert len(opportunities) == 1
    assert opportunities[0].applied_at is None
    assert opportunities[0].score is None
    assert opportunities[0].stage == Stage.SAVED
    assert opportunities[0].stage_group == StageGroup.PRE_APPLY


def test_yaml_repository_raises_not_found_when_file_missing(tmp_path: Path) -> None:
    repo = YamlOfferRepository(data_dir=tmp_path)
    with pytest.raises(TrackerNotFoundError):
        repo.list_all()


def test_yaml_repository_raises_invalid_data_on_malformed_yaml(tmp_path: Path) -> None:
    tracker_path = tmp_path / "applications" / "tracker.yaml"
    tracker_path.parent.mkdir(parents=True)
    tracker_path.write_text("opportunities: [unterminated", encoding="utf-8")

    repo = YamlOfferRepository(data_dir=tmp_path)
    with pytest.raises(InvalidTrackerDataError) as exc_info:
        repo.list_all()
    assert "non_existent_stage" not in exc_info.value.message


def test_yaml_repository_raises_invalid_data_on_unknown_stage(tmp_path: Path) -> None:
    tracker_path = tmp_path / "applications" / "tracker.yaml"
    tracker_path.parent.mkdir(parents=True)
    tracker_path.write_text(
        yaml.safe_dump(
            {
                "schema_version": 2,
                "opportunities": [
                    {
                        "id": "bad-stage",
                        "dedupe_key": "bad::stage",
                        "company": "Oops Corp",
                        "role": "Dev",
                        "stage": "non_existent_stage",
                        "last_activity_at": "2026-12-01",
                    }
                ],
            }
        ),
        encoding="utf-8",
    )

    repo = YamlOfferRepository(data_dir=tmp_path)
    with pytest.raises(InvalidTrackerDataError) as exc_info:
        repo.list_all()
    assert "non_existent_stage" not in exc_info.value.message


def test_yaml_repository_save_all_is_atomic_preserves_metadata_and_syncs_bucket(
    tmp_path: Path,
) -> None:
    tracker_path = tmp_path / "applications" / "tracker.yaml"
    tracker_path.parent.mkdir(parents=True)
    tracker_path.write_text(
        yaml.safe_dump(
            {
                "schema_version": 2,
                "sources": {"coverage": "custom-source"},
                "stage_catalog": {"saved": {"label_en": "Saved"}},
                "opportunities": [],
            }
        ),
        encoding="utf-8",
    )

    repo = YamlOfferRepository(data_dir=tmp_path)
    opp = make_opportunity(id="opp-1", company="Gamma", stage=Stage.OFFER)
    repo.save_all([opp])

    raw = yaml.safe_load(tracker_path.read_text(encoding="utf-8"))
    assert raw["schema_version"] == 2
    assert raw["sources"] == {"coverage": "custom-source"}
    assert "stage_catalog" in raw
    assert raw["opportunities"][0]["stage"] == "offer"
    assert raw["opportunities"][0]["bucket"] == "active"

    # Ensure no temporary files are left behind in applications/
    files_in_dir = [p.name for p in tracker_path.parent.iterdir()]
    assert sorted(p for p in files_in_dir if not p.endswith(".lock")) == ["tracker.yaml"]

    reloaded = repo.list_all()
    assert len(reloaded) == 1
    assert reloaded[0].id == "opp-1"
    assert reloaded[0].stage == Stage.OFFER


def test_yaml_repository_mutate_preserves_unknown_fields_on_edited_and_untouched_rows(
    tmp_path: Path,
) -> None:
    tracker_path = tmp_path / "applications" / "tracker.yaml"
    tracker_path.parent.mkdir(parents=True)
    tracker_path.write_text(
        yaml.safe_dump(
            {
                "schema_version": 2,
                "opportunities": [
                    {
                        "id": "opp-a",
                        "dedupe_key": "a::role::2026-12-01",
                        "company": "Alpha",
                        "role": "Engineer",
                        "stage": "applied",
                        "last_activity_at": "2026-12-01",
                        "offer_summary": "Alpha custom summary",
                    },
                    {
                        "id": "opp-b",
                        "dedupe_key": "b::role::2026-12-01",
                        "company": "Beta",
                        "role": "Architect",
                        "stage": "recruiter",
                        "last_activity_at": "2026-12-01",
                        "offer_summary": "Beta custom summary expected by agent skills",
                        "custom_agent_flag": True,
                    },
                ],
            }
        ),
        encoding="utf-8",
    )

    repo = YamlOfferRepository(data_dir=tmp_path)

    def _edit_a(opps: list[Opportunity]) -> tuple[list[Opportunity], None]:
        updated = [
            o.transition_stage(
                to_stage=Stage.TECHNICAL,
                today=date(2026, 12, 4),
                at_iso="2026-12-04T10:00:00Z",
                comment="Passed screening",
            )
            if o.id == "opp-a"
            else o
            for o in opps
        ]
        return updated, None

    repo.mutate(_edit_a)

    raw = yaml.safe_load(tracker_path.read_text(encoding="utf-8"))
    by_id = {item["id"]: item for item in raw["opportunities"]}
    assert by_id["opp-a"]["stage"] == "technical"
    assert by_id["opp-a"]["offer_summary"] == "Alpha custom summary"
    assert by_id["opp-b"]["offer_summary"] == "Beta custom summary expected by agent skills"
    assert by_id["opp-b"]["custom_agent_flag"] is True


def test_yaml_repository_rejects_duplicate_ids_and_non_numeric_scores(tmp_path: Path) -> None:
    tracker_path = tmp_path / "applications" / "tracker.yaml"
    tracker_path.parent.mkdir(parents=True)
    tracker_path.write_text(
        yaml.safe_dump(
            {
                "schema_version": 2,
                "opportunities": [
                    {
                        "id": "dup-id",
                        "dedupe_key": "a::1",
                        "company": "A",
                        "role": "R",
                        "stage": "applied",
                        "last_activity_at": "2026-12-01",
                    },
                    {
                        "id": "dup-id",
                        "dedupe_key": "b::2",
                        "company": "B",
                        "role": "R",
                        "stage": "applied",
                        "last_activity_at": "2026-12-01",
                    },
                ],
            }
        ),
        encoding="utf-8",
    )
    repo = YamlOfferRepository(data_dir=tmp_path)
    with pytest.raises(InvalidTrackerDataError) as dup_exc:
        repo.list_all()
    assert dup_exc.value.details[0]["issue"] == "duplicate_id"

    tracker_path.write_text(
        yaml.safe_dump(
            {
                "schema_version": 2,
                "opportunities": [
                    {
                        "id": "bad-score",
                        "dedupe_key": "a::1",
                        "company": "A",
                        "role": "R",
                        "stage": "applied",
                        "last_activity_at": "2026-12-01",
                        "score": {"total": "not-a-number"},
                    }
                ],
            }
        ),
        encoding="utf-8",
    )
    with pytest.raises(InvalidTrackerDataError):
        repo.list_all()


def test_yaml_repository_concurrent_mutate_and_replace_failure_cleanup(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    tracker_path = tmp_path / "applications" / "tracker.yaml"
    tracker_path.parent.mkdir(parents=True)
    tracker_path.write_text(
        yaml.safe_dump({"schema_version": 2, "opportunities": []}),
        encoding="utf-8",
    )
    repo = YamlOfferRepository(data_dir=tmp_path)

    def _append_one(idx: int) -> None:
        def _mut(opps: list[Opportunity]) -> tuple[list[Opportunity], None]:
            return [*opps, make_opportunity(id=f"opp-{idx}", company=f"Co {idx}")], None

        repo.mutate(_mut)

    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(_append_one, range(8)))

    assert len(repo.list_all()) == 8

    # Simulated os.replace failure must preserve original tracker and leave no .tmp files
    before_bytes = tracker_path.read_text(encoding="utf-8")

    def _boom(_src: object, _dst: object) -> None:
        raise OSError("disk full")

    monkeypatch.setattr("os.replace", _boom)
    with pytest.raises(StorageIOError):
        repo.save_all([])

    assert tracker_path.read_text(encoding="utf-8") == before_bytes
    leftover_tmps = [p.name for p in tracker_path.parent.iterdir() if p.name.endswith(".tmp")]
    assert leftover_tmps == []

