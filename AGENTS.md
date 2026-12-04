# AGENTS.md — Career Command Center

Local-first, open-source-ready command center for job application tracking, reusable application Q&A, interview preparation, and technical practice.

## Language Policy

- **Repository artifacts (code, comments, identifiers, docs, specs, tests, commit messages, sample data):** strictly **English**.
- **Application UI:** **bilingual (EN / ES)** with an instant top-bar language switcher so interviews and preparation work smoothly in both languages.

## Locked Stack & Architecture

- **Backend (`backend/`):** Python 3.11+ + FastAPI + Pydantic v2 + pytest.
  - **Lightweight hexagonal architecture** (no heavy DDD boilerplate): `domain/` (entities, enums, pure rules — zero framework/YAML imports), `application/` (use cases + ports such as `OfferRepository`), `infrastructure/` (atomic YAML adapter first, SQLite-ready later, FastAPI routers/DTOs).
- **Frontend (`frontend/`):** Vite + React + TypeScript + Tailwind CSS + TanStack Query + Zod + Vitest (no Next.js).
  - Browser target: latest 2 releases of modern Chrome/Firefox/Edge (desktop-first responsive local app).
- **Decoupled Data:** this repo never stores private data. It reads `CAREER_DATA_DIR` from `.env` (defaults to `./data/sample` for demos/CI; locally points to a gitignored or external private data directory).

## Development Rules

- **Strict TDD:** red test → minimal implementation → green → verify.
- **Strict Privacy:** never commit `.env`, `data/local/`, real applications, personal emails, IDs, or secrets.
- **Living User Manual:** every user-facing feature or UI/API behavior change MUST update `docs/USER_MANUAL.md` in the same PR (enforced by `./scripts/check_user_manual.sh` and CI).
- **Repository Skills:** `.agents/skills/` contains 22 versioned skills copied from `ai-config`. Load the relevant skill before implementing each layer (`nico-python`, `nico-api-design`, `nico-testing`, `nico-typescript`, `nico-react-nextjs`, `nico-tailwind`, `nico-tanstack-query`, `nico-zod`, `nico-forms-inputs`, `nico-accessibility`, `nico-ui-ux`, `nico-vitest`, `run-interview-practice`).
- **Commits:** small, descriptive (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`) and only when requested by the user (except `STATUS.md`/`DECISIONS.md` checkpoints).

## Target Verification Commands (after scaffold)

- Backend: `pytest` (domain/use-case tests with `InMemoryOfferRepository` + FastAPI endpoint tests).
- Frontend: `npm run typecheck` (`tsc --noEmit`) and `npm test` (`vitest run`).
- One-command local startup: `./scripts/dev.sh` (or `make dev`).

## Sources of Truth

- Functional/non-functional specification & roadmap: `docs/REQUIREMENTS.md`
- Current operational status: `STATUS.md`
- Architecture & product decisions: `DECISIONS.md`
  *(Query on demand with `grep -iE "^## |<topic>" DECISIONS.md`.)*
