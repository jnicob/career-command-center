# Career Command Center

Local-first, open-source-ready command center to track job applications end-to-end, reuse answers to recurring application form questions, keep company/role briefs at hand during calls, and practice interviews and technical challenges.

## Key Features

- **15-Stage Pipeline with Icons & Colors:** visual funnel covering pre-application, waiting, active interview stages, paused processes (`on_hold`), closures, and automatic `30+ days no-response` (`ghosted`) detection.
- **Filtering, Search & Sorting:** combine filters by stage, date range, profile focus, source, and pending reminders; instant search by company/role/notes; sort by stage, application date, last activity, score, or company.
- **Audited Manual Stage Transitions:** update any application's stage with contextual comments, rejection reasons, learnings, and follow-up reminders stored in an immutable `history[]` timeline.
- **Quick Entry & Agent Compatibility:** add opportunities via UI or AI agents against the same human-readable YAML store (`applications/tracker.yaml`).
- **Searchable Application Q&A Bank (`application_qa`):** store answers submitted in application forms (salary expectations, availability, motivation, domain fit) and search/copy them across all applications.
- **Active Interview & Technical Practice:** per-opportunity interview preparation (compatible with `run-interview-practice`), technical/architecture practice checklists, bilingual STAR story bank (EN/ES), and stage-specific playbooks.
- **Instant Bilingual UI (EN / ES):** one-click language switcher so you can prepare and run interviews seamlessly in English or Spanish.
- **Privacy by Design:** zero personal data lives in this repository. Local data is loaded via `CAREER_DATA_DIR` from `.env` (gitignored), with an anonymized demo dataset in `data/sample/`.

## Architecture

- **Backend (`backend/`):** Python 3.11+ + FastAPI + Pydantic v2 + pytest using **lightweight hexagonal architecture** (`domain/`, `application/`, `infrastructure/`) behind an `OfferRepository` port (YAML adapter first, SQLite-ready).
- **Frontend (`frontend/`):** Vite + React + TypeScript + Tailwind CSS + TanStack Query + Zod + Vitest.
- **AI-Assisted Engineering (`.agents/skills/`):** includes 22 curated agent skills for Python, API design, React/TypeScript, Tailwind, TanStack Query, Zod, Vitest, TDD, accessibility, security, and interview practice.

## Local Setup

```bash
cp .env.example .env
# Optional: point CAREER_DATA_DIR in .env to your private career data directory
```

See [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) for the full functional/non-functional specification and future roadmap.
