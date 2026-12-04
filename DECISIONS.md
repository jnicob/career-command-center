# DECISIONS — career-command-center

Short architecture and product decision log (≤6 lines per entry).

## 2026-12-03 — English-only repository, bilingual EN/ES UI, and versioned `.agents/skills/` [decision]
- **Context:** Prepare the repository to be open-sourced as a technical portfolio piece while supporting job searches and interviews in both English and Spanish.
- **Findings / Discarded:** Discarded keeping repository docs in Spanish (limits public reach) and discarded keeping skills external-only (hides AI-assisted engineering practices). Verified zero PII/personal paths in copied skills and removed `__pycache__`.
- **Decision:** Keep all repository code, comments, docs, specs, sample data, and commits strictly in **English**; add **FR-12** for an instant **EN / ES UI switcher**; keep the 22 curated skills versioned under `.agents/skills/`.
- **Refs:** `AGENTS.md`, `README.md`, `docs/REQUIREMENTS.md`.

## 2026-12-03 — Separate clean repository (open-source ready) decoupled from private data [decision]
- **Context:** Enable publishing the dashboard publicly later without risking private data leaks from git history.
- **Findings / Discarded:** Discarded making `career-data-private` public (git history includes CVs, salary targets, and private notes).
- **Decision:** Create `career-command-center` as a clean standalone repo reading `CAREER_DATA_DIR` from `.env` (gitignored), with an anonymized demo dataset in `data/sample/` for demos/CI and public release planned once the MVP matures.
- **Refs:** `AGENTS.md`, `.env.example`, `docs/REQUIREMENTS.md`.

## 2026-12-03 — Stack & scope: lightweight hexagonal FastAPI + Vite/React/TS + 15 stages + Q&A bank [decision]
- **Context:** Lock technical stack and MVP boundaries before starting TDD implementation.
- **Findings / Discarded:** Discarded Next.js (unnecessary for a 100% local app), MongoDB, and heavy DDD boilerplate.
- **Decision:** Python + FastAPI + Pydantic v2 + pytest (`domain/`, `application/`, `infrastructure/`, `OfferRepository` over YAML swappable to SQLite), Vite + React + TS + Tailwind + TanStack Query + Zod + Vitest, 15 stages with icons/colors, searchable `application_qa` bank, and active interview/technical practice. AI suggestions panel and email sync logged as post-MVP roadmap items.
- **Refs:** `docs/REQUIREMENTS.md`.

## 2026-12-03 — Domain-owned 15-stage catalog, atomic YAML persistence, and non-destructive stale detection [decision]
- **Context:** Finalize persistence and domain invariants before implementing the first TDD tracer slice.
- **Findings / Discarded:** Discarded mutating YAML on read for `30d+` ghosted detection and discarded client-server databases (Postgres/Docker) for a local single-user app; kept YAML behind `OfferRepository` for git-friendly AI-agent compatibility until SQLite (`FUT-03`) is needed.
- **Decision:** Keep the 15-stage catalog canonical in `domain/stages.py`, derive `stage_group` from `stage` (syncing `bucket` on write), compute `is_stale`/`days_since_activity` non-destructively on read, and persist YAML atomically (`tmp + fsync + os.replace` + `flock` on writes) while preserving top-level metadata.
- **Refs:** `docs/REQUIREMENTS.md`, `backend/src/career_command_center/domain/stages.py`, `backend/src/career_command_center/infrastructure/repositories/yaml_repo.py`.

## 2026-12-04 — Living User Manual enforcement & UX defaults for stage filters and missing links [decision]
- **Context:** Keep `docs/USER_MANUAL.md` permanently synchronized with code changes, reduce filter clutter across 15 stages, and handle entries without `official_url`.
- **Findings / Discarded:** Discarded showing all 15 stages unconditionally (empty stage chips add visual noise) and discarded manual-only doc reminders. Entries imported from confirmation emails often lack a posting URL.
- **Decision:** Enforce `docs/USER_MANUAL.md` updates via `scripts/check_user_manual.sh`, GitHub Actions CI, PR template, and `AGENTS.md`; show `count > 0` stage chips by default with a "Show all 15" toggle and a collapsible Stage Guide; resolve links via `official_url -> source_urls[0] -> company_url` (HTTP/S only) and enable URL editing in the detail drawer; guard YAML mutations with non-destructive merging in `OfferRepository.mutate()` under `LOCK_EX`.
- **Refs:** `docs/USER_MANUAL.md`, `scripts/check_user_manual.sh`, `.github/workflows/ci.yml`, `frontend/src/components/StageFilterStrip.tsx`.

## 2026-12-04 — Defer SQLite; prioritize Assistant-via-API workflows & deterministic insights [decision]
- **Context:** Decide post-MVP priorities between SQLite storage (`FUT-03`), embedded AI APIs (`FUT-01`), and external AI assistant integration.
- **Findings / Discarded:** Discarded adding SQLite now (atomic YAML handles personal-scale datasets in milliseconds with clean git diffs and zero sync friction). Deferred embedded LLM calls (`AiProvider` with DeepSeek/Kimi/Ollama/Codex CLI) as a documented future TODO toward full standalone autonomy.
- **Decision:** Keep YAML as primary persistence, ship deterministic pipeline analytics (`GET /api/insights`), explicit mutation `source` attribution (`manual` / `assistant_sync`), one-click assistant prompts in the UI, and a portable `career-assistant-sync` skill + `docs/AI_INTEGRATION.md` guide so Antigravity/Codex can sync emails and enrich records via local REST APIs with human approval.
- **Refs:** `docs/REQUIREMENTS.md`, `docs/AI_INTEGRATION.md`, `.agents/skills/career-assistant-sync/SKILL.md`.
