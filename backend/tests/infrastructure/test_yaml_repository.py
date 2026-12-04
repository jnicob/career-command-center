from __future__ import annotations

from datetime import date
from pathlib import Path

import pytest
import yaml

from career_command_center.domain.errors import InvalidTrackerDataError, TrackerNotFoundError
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
    with pytest.raises(InvalidTrackerDataError):
        repo.list_all()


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
    with pytest.raises(InvalidTrackerDataError):
        repo.list_all()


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
