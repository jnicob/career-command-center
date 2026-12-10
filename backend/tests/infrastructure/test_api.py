from __future__ import annotations

from datetime import date
from pathlib import Path

from fastapi.testclient import TestClient

from career_command_center.domain.stages import Stage
from career_command_center.infrastructure.api.app import create_app
from career_command_center.infrastructure.config import Settings
from career_command_center.infrastructure.repositories.in_memory import InMemoryOfferRepository
from career_command_center.infrastructure.repositories.yaml_repo import YamlOfferRepository
from tests.factories import make_opportunity

SAMPLE_DATA_DIR = Path(__file__).resolve().parents[3] / "data" / "sample"


def _isolated_settings(tmp_dir: Path = SAMPLE_DATA_DIR) -> Settings:
    return Settings(career_data_dir=tmp_dir)


def test_health_endpoint_returns_ok_without_leaking_paths() -> None:
    app = create_app(settings=_isolated_settings(), repo=InMemoryOfferRepository())
    client = TestClient(app)

    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body == {"status": "ok", "storage": "yaml"}


def test_stages_endpoint_returns_canonical_15_stage_catalog() -> None:
    app = create_app(settings=_isolated_settings(), repo=InMemoryOfferRepository())
    client = TestClient(app)

    response = client.get("/api/stages")
    assert response.status_code == 200
    payload = response.json()
    assert len(payload["stages"]) == 15
    assert payload["stages"][0]["code"] == "saved"
    assert payload["stages"][0]["group"] == "pre_apply"
    assert payload["stages"][0]["label_en"] == "Saved"
    assert payload["stages"][0]["label_es"] == "Guardada"
    assert payload["stages"][0]["icon"] == "bookmark"
    assert payload["stages"][0]["color"] == "slate"
    assert payload["stages"][0]["order"] == 0
    assert payload["stages"][0]["description_en"]
    assert payload["stages"][0]["description_es"]


def test_opportunities_endpoint_returns_sample_yaml_data_and_pagination() -> None:
    repo = YamlOfferRepository(data_dir=SAMPLE_DATA_DIR)
    app = create_app(
        settings=_isolated_settings(),
        repo=repo,
        today_provider=lambda: date(2026, 12, 3),
    )
    client = TestClient(app)

    response = client.get("/api/opportunities?limit=1")
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 2
    assert body["limit"] == 1
    assert body["next_cursor"] == "1"
    assert len(body["items"]) == 1
    assert body["items"][0]["company"] == "Acme Health Tech"
    assert body["items"][0]["source_urls"] == ["https://example.com/jobs/acme-health-fhir"]
    assert body["items"][0]["stage"] == "technical"
    assert body["items"][0]["stage_group"] == "active"
    assert body["items"][0]["is_stale"] is False
    assert body["group_counts"] == {
        "pre_apply": 0,
        "waiting": 1,
        "active": 1,
        "closed": 0,
    }
    assert body["stale_count"] == 0

    second_page = client.get("/api/opportunities?limit=1&cursor=1")
    assert second_page.status_code == 200
    assert second_page.json()["items"][0]["company"] == "Nimbus AI"
    assert second_page.json()["next_cursor"] is None


def test_opportunities_endpoint_returns_standard_error_on_invalid_pagination() -> None:
    app = create_app(settings=_isolated_settings(), repo=InMemoryOfferRepository())
    client = TestClient(app)

    response = client.get("/api/opportunities?limit=0")
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "invalid_pagination"
    assert body["error"]["details"][0]["field"] == "limit"

    bad_cursor = client.get("/api/opportunities?cursor=abc")
    assert bad_cursor.status_code == 400
    assert bad_cursor.json()["error"]["code"] == "invalid_pagination"


def test_opportunities_endpoint_returns_503_when_tracker_missing_without_leaking_path(
    tmp_path: Path,
) -> None:
    repo = YamlOfferRepository(data_dir=tmp_path)
    app = create_app(settings=_isolated_settings(tmp_path), repo=repo)
    client = TestClient(app)

    response = client.get("/api/opportunities")
    assert response.status_code == 503
    body = response.json()
    assert body["error"]["code"] == "tracker_not_found"
    assert str(tmp_path) not in body["error"]["message"]


def test_cors_allows_localhost_and_rejects_external_origins() -> None:
    app = create_app(
        settings=_isolated_settings(),
        repo=InMemoryOfferRepository([make_opportunity(stage=Stage.APPLIED)]),
    )
    client = TestClient(app)

    allowed = client.get("/api/stages", headers={"Origin": "http://localhost:5173"})
    assert allowed.headers.get("access-control-allow-origin") == "http://localhost:5173"

    blocked = client.get("/api/stages", headers={"Origin": "https://evil.example"})
    assert "access-control-allow-origin" not in blocked.headers


def test_opportunities_endpoint_supports_stage_counts_and_combinable_filters() -> None:
    repo = YamlOfferRepository(data_dir=SAMPLE_DATA_DIR)
    app = create_app(
        settings=_isolated_settings(),
        repo=repo,
        today_provider=lambda: date(2026, 12, 3),
    )
    client = TestClient(app)

    filtered = client.get("/api/opportunities?stage=technical&q=acme")
    assert filtered.status_code == 200
    body = filtered.json()
    assert body["total"] == 1
    assert body["unfiltered_total"] == 2
    assert body["stage_counts"]["technical"] == 1
    assert body["stage_counts"]["on_hold"] == 1
    assert body["stage_counts"]["saved"] == 0
    assert body["items"][0]["company"] == "Acme Health Tech"
    assert "healthcare" in body["available_focuses"]
    assert "sample" in body["available_sources"]


def test_opportunities_endpoint_supports_sorting_params() -> None:
    repo = YamlOfferRepository(data_dir=SAMPLE_DATA_DIR)
    app = create_app(
        settings=_isolated_settings(),
        repo=repo,
        today_provider=lambda: date(2026, 12, 3),
    )
    client = TestClient(app)

    desc_company = client.get("/api/opportunities?sort_by=company&sort_dir=desc")
    assert desc_company.status_code == 200
    assert [i["company"] for i in desc_company.json()["items"]] == [
        "Nimbus AI",
        "Acme Health Tech",
    ]

    asc_score = client.get("/api/opportunities?sort_by=score&sort_dir=asc")
    assert asc_score.status_code == 200
    assert [i["company"] for i in asc_score.json()["items"]] == [
        "Nimbus AI",
        "Acme Health Tech",
    ]


def test_stage_transition_mark_ghosted_and_reminders_endpoints() -> None:
    repo = InMemoryOfferRepository(
        [
            make_opportunity(
                id="opp-stale",
                company="Stale Co",
                stage=Stage.APPLIED,
                last_activity_at=date(2026, 10, 1),
                next_action="Ping recruiter",
                next_action_due=date(2026, 12, 1),
            ),
        ]
    )
    app = create_app(
        settings=_isolated_settings(),
        repo=repo,
        today_provider=lambda: date(2026, 12, 4),
    )
    client = TestClient(app)

    reminders = client.get("/api/reminders")
    assert reminders.status_code == 200
    assert reminders.json()["overdue_count"] == 1
    assert reminders.json()["items"][0]["id"] == "opp-stale"

    patch_res = client.patch(
        "/api/opportunities/opp-stale/stage",
        json={
            "to_stage": "on_hold",
            "comment": "Budget frozen",
            "next_action": "Follow up in Q1",
            "next_action_due": "2027-01-15",
            "update_next_action": True,
        },
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["stage"] == "on_hold"
    assert patch_res.json()["next_action"] == "Follow up in Q1"

    not_found = client.patch(
        "/api/opportunities/unknown-id/stage",
        json={"to_stage": "rejected"},
    )
    assert not_found.status_code == 404
    assert not_found.json()["error"]["code"] == "opportunity_not_found"

    # Add a second stale opportunity and test bulk mark-stale-ghosted
    repo.save_all(
        [
            make_opportunity(
                id="opp-ghost",
                company="Ghost Co",
                stage=Stage.VIEWED,
                last_activity_at=date(2026, 10, 1),
            )
        ]
    )
    # Empty opportunity_ids must update zero rows; apply_all=True transitions stale rows
    empty_ghost = client.post("/api/opportunities/mark-stale-ghosted", json={"opportunity_ids": []})
    assert empty_ghost.status_code == 200
    assert empty_ghost.json() == {"updated_ids": [], "updated_count": 0}

    ghost_res = client.post("/api/opportunities/mark-stale-ghosted", json={"apply_all": True})
    assert ghost_res.status_code == 200
    assert ghost_res.json() == {"updated_ids": ["opp-ghost"], "updated_count": 1}


def test_create_detail_update_and_qa_search_endpoints() -> None:
    repo = InMemoryOfferRepository()
    app = create_app(
        settings=_isolated_settings(),
        repo=repo,
        today_provider=lambda: date(2026, 12, 4),
    )
    client = TestClient(app)

    create_res = client.post(
        "/api/opportunities",
        json={
            "company": "Nordic Bio",
            "role": "Staff Full-Stack Engineer",
            "stage": "applied",
            "profile_focus": "fullstack",
            "official_url": "https://example.com/nordic",
            "application_qa": [
                {
                    "question": "What is your daily rate?",
                    "answer": "450 EUR/day",
                    "tags": ["rate", "freelance"],
                }
            ],
        },
    )
    assert create_res.status_code == 201
    created_id = create_res.json()["id"]

    dup_res = client.post(
        "/api/opportunities",
        json={
            "company": "Nordic Bio",
            "role": "Staff Full-Stack Engineer",
            "stage": "applied",
        },
    )
    assert dup_res.status_code == 409
    assert dup_res.json()["error"]["code"] == "duplicate_opportunity"

    detail_res = client.get(f"/api/opportunities/{created_id}")
    assert detail_res.status_code == 200
    assert len(detail_res.json()["application_qa"]) == 1
    assert len(detail_res.json()["history"]) == 1

    patch_res = client.patch(
        f"/api/opportunities/{created_id}",
        json={
            "private_notes": "Ask about architecture roadmap",
            "company_url": "https://example.com/nordic-co",
        },
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["private_notes"] == "Ask about architecture roadmap"
    assert patch_res.json()["company_url"] == "https://example.com/nordic-co"

    qa_res = client.get("/api/qa?q=450")
    assert qa_res.status_code == 200
    assert qa_res.json()["total"] == 1
    assert qa_res.json()["items"][0]["company"] == "Nordic Bio"


def test_evidence_endpoint_loads_and_filters_sample_evidence_bank() -> None:
    from career_command_center.infrastructure.repositories.evidence_repo import (
        YamlEvidenceRepository,
    )

    app = create_app(
        settings=_isolated_settings(),
        repo=InMemoryOfferRepository(),
        evidence_repo=YamlEvidenceRepository(data_dir=SAMPLE_DATA_DIR),
    )
    client = TestClient(app)

    all_res = client.get("/api/evidence")
    assert all_res.status_code == 200
    assert all_res.json()["total"] == 3
    assert "FastAPI" in all_res.json()["available_technologies"]

    filtered = client.get("/api/evidence?tech=FHIR")
    assert filtered.status_code == 200
    assert filtered.json()["total"] == 1
    assert filtered.json()["items"][0]["id"] == "claim-demo-api-gateway"
    assert filtered.json()["items"][0]["star_en"]["task"]
    assert filtered.json()["items"][0]["star_es"]["task"]


def test_api_rejects_whitespace_fields_and_unsafe_url_schemes_without_mutating_yaml(
    tmp_path: Path,
) -> None:
    tracker_path = tmp_path / "applications" / "tracker.yaml"
    tracker_path.parent.mkdir(parents=True)
    initial_content = "schema_version: 2\nopportunities: []\n"
    tracker_path.write_text(initial_content, encoding="utf-8")

    repo = YamlOfferRepository(data_dir=tmp_path)
    app = create_app(
        settings=_isolated_settings(tmp_path),
        repo=repo,
        today_provider=lambda: date(2026, 12, 4),
    )
    client = TestClient(app)

    blank_company = client.post(
        "/api/opportunities",
        json={"company": "   ", "role": "Engineer", "stage": "applied"},
    )
    assert blank_company.status_code == 422

    blank_qa = client.post(
        "/api/opportunities",
        json={
            "company": "Acme",
            "role": "Engineer",
            "stage": "applied",
            "application_qa": [{"question": "   ", "answer": "50k"}],
        },
    )
    assert blank_qa.status_code == 422

    bad_url = client.post(
        "/api/opportunities",
        json={
            "company": "Acme",
            "role": "Engineer",
            "stage": "applied",
            "official_url": "javascript:alert(1)",
        },
    )
    assert bad_url.status_code == 422
    assert tracker_path.read_text(encoding="utf-8") == initial_content


def test_atomic_qa_add_and_delete_endpoints(tmp_path: Path) -> None:
    repo = InMemoryOfferRepository([make_opportunity(id="opp-1")])
    app = create_app(
        settings=_isolated_settings(tmp_path),
        repo=repo,
        today_provider=lambda: date(2026, 12, 4),
    )
    client = TestClient(app)

    add_res = client.post(
        "/api/opportunities/opp-1/qa",
        json={"question": "Remote policy?", "answer": "100% remote", "tags": ["remote"], "asked_at": "2026-12-04"},
    )
    assert add_res.status_code == 201
    assert len(add_res.json()["application_qa"]) == 1

    del_res = client.delete("/api/opportunities/opp-1/qa/0")
    assert del_res.status_code == 200
    assert len(del_res.json()["application_qa"]) == 0


def test_insights_endpoint_and_assistant_sync_source_attribution(tmp_path: Path) -> None:
    repo = InMemoryOfferRepository(
        [
            make_opportunity(
                id="opp-1",
                company="Acme Health",
                stage=Stage.APPLIED,
                last_activity_at=date(2026, 10, 1),
                official_url=None,
                source_urls=(),
            )
        ]
    )
    app = create_app(
        settings=_isolated_settings(tmp_path),
        repo=repo,
        today_provider=lambda: date(2026, 12, 4),
    )
    client = TestClient(app)

    insights_res = client.get("/api/insights")
    assert insights_res.status_code == 200
    body = insights_res.json()
    assert len(body["follow_up_priorities"]) == 1
    assert body["follow_up_priorities"][0]["reason_code"] == "stale_waiting"
    assert "focus_breakdown" in body
    assert "cv_variant_breakdown" in body
    assert "data_gaps" in body

    # External assistant updating stage with explicit source="assistant_sync"
    patch_res = client.patch(
        "/api/opportunities/opp-1/stage",
        json={
            "to_stage": "recruiter",
            "comment": "Interview invite received via Gmail",
            "source": "assistant_sync",
        },
    )
    assert patch_res.status_code == 200
    detail = client.get("/api/opportunities/opp-1").json()
    assert detail["history"][-1]["source"] == "assistant_sync"


def test_create_and_patch_opportunity_accepts_validated_score(tmp_path: Path) -> None:
    repo = InMemoryOfferRepository([])
    app = create_app(
        settings=_isolated_settings(tmp_path),
        repo=repo,
        today_provider=lambda: date(2026, 12, 5),
    )
    client = TestClient(app)

    # Step 1: save an email-discovered lead with score=None
    create_res = client.post(
        "/api/opportunities",
        json={
            "company": "MedFlow Labs",
            "role": "Senior Backend Engineer",
            "stage": "saved",
            "official_url": "https://www.linkedin.com/jobs/view/1234567890/",
            "source": "assistant_sync",
        },
    )
    assert create_res.status_code == 201
    created = create_res.json()
    assert created["score"] is None
    opp_id = created["id"]

    # Step 2: enrich the saved lead after evaluating the pasted posting detail
    patch_res = client.patch(
        f"/api/opportunities/{opp_id}",
        json={
            "profile_focus": "healthcare",
            "company_summary": "Digital health backend platform.",
            "score": {
                "total": 86,
                "experience": 90,
                "stack": 85,
                "seniority": 88,
                "conditions": 82,
                "strategic_interest": 85,
            },
        },
    )
    assert patch_res.status_code == 200
    patched = patch_res.json()
    assert patched["score"]["total"] == 86
    assert patched["score"]["stack"] == 85
    assert patched["score"]["scored_at"] is not None

    # Direct create with score also works
    direct_res = client.post(
        "/api/opportunities",
        json={
            "company": "DirectEval Corp",
            "role": "Staff Python Engineer",
            "stage": "saved",
            "official_url": "https://www.infojobs.net/oferta/98765",
            "source": "assistant_sync",
            "score": {"total": 79, "experience": 80, "stack": 85},
        },
    )
    assert direct_res.status_code == 201
    assert direct_res.json()["score"]["total"] == 79
    assert direct_res.json()["score"]["scored_at"] is not None

    # Out-of-range score rejected with 422
    bad_res = client.patch(
        f"/api/opportunities/{opp_id}",
        json={"score": {"total": 120}},
    )
    assert bad_res.status_code == 422


def test_api_supports_accent_insensitive_search_and_optional_stage_changed_at() -> None:
    repo = InMemoryOfferRepository(
        [
            make_opportunity(
                id="opp-solaris",
                company="Soláris Técnica",
                role="Programador full stack",
                stage=Stage.APPLIED,
                applied_at=date(2026, 11, 26),
                last_activity_at=date(2026, 11, 26),
            )
        ]
    )
    app = create_app(
        settings=_isolated_settings(),
        repo=repo,
        today_provider=lambda: date(2026, 12, 9),
    )
    client = TestClient(app)

    search_res = client.get("/api/opportunities?q=solaris")
    assert search_res.status_code == 200
    assert [item["id"] for item in search_res.json()["items"]] == ["opp-solaris"]

    patch_res = client.patch(
        "/api/opportunities/opp-solaris/stage",
        json={
            "to_stage": "rejected",
            "comment": "LinkedIn rejection email",
            "changed_at": "2026-12-03",
            "source": "assistant_sync",
        },
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["last_activity_at"] == "2026-12-03"
    assert patch_res.json()["days_since_activity"] == 6

    detail_res = client.get("/api/opportunities/opp-solaris")
    assert detail_res.status_code == 200
    assert detail_res.json()["history"][-1]["at"] == "2026-12-03T12:00:00Z"

    invalid_date = client.patch(
        "/api/opportunities/opp-solaris/stage",
        json={"to_stage": "rejected", "changed_at": "not-a-date"},
    )
    assert invalid_date.status_code == 422









