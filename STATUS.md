# STATUS — career-command-center

Updated: 2026-12-03 · Branch: `main`

## Now
- **Requirements validated** (`docs/REQUIREMENTS.md` v1.2) and **end-to-end TDD tracer slice completed & verified** (33 backend tests, 10 frontend tests, `tsc --noEmit` clean, live `./scripts/dev.sh` smoke test verified against `CAREER_DATA_DIR`).
- Ready for the next MVP TDD increment (FR-02 filters/search/sorting and FR-03 manual stage transitions with audited comments) or an initial git commit when requested.

## Done
- **Backend (`backend/`):** lightweight hexagonal scaffold (`domain/`, `application/`, `infrastructure/`), canonical 15-stage catalog in `domain/stages.py`, pure `is_stale` (30d+) rule, `OfferRepository` port, `InMemoryOfferRepository`, atomic `YamlOfferRepository` (`tmp` + `fsync` + `os.replace` + `flock` + metadata preservation), lazy immutable `Settings`, and FastAPI app (`GET /api/health`, `GET /api/stages`, `GET /api/opportunities` with cursor pagination, unified error shape, and localhost CORS).
- **Frontend (`frontend/`):** Vite + React 19 + TypeScript + Tailwind v4 + TanStack Query v5 + Zod + Vitest; instant EN/ES switcher (`FR-12`, persisted in `localStorage`), static-class accessible 15-stage `StageBadge` (Lucide icon + color + localized label), KPI cards, 15-stage catalog strip, and accessible responsive `OpportunitiesTable` with loading/error/retry/empty states.
- **Tooling:** `./scripts/dev.sh` and `Makefile` (`make dev`, `make test`) verified with live backend + frontend startup and clean shutdown.

## Next Action
1. Commit the tracer slice when requested by the user.
2. Implement **FR-02** (combinable filters by stage/group/focus/source/reminders, instant search, and multi-column sorting) in TDD across backend + frontend.
3. Implement **FR-03** & **FR-04** (manual stage transitions with audited `history[]` comments, closed-stage learnings/rejection reasons, and explicit `30d+` → `ghosted` transition).

## Sources of Truth
- `docs/REQUIREMENTS.md` · `AGENTS.md` · `DECISIONS.md` · `data/sample/applications/tracker.yaml`
- Real personal data loaded strictly via `CAREER_DATA_DIR` in `.env` (outside git).
