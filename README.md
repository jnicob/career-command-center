# Career Command Center

Local-first, open-source-ready command center to track job applications end-to-end, reuse answers to recurring application form questions, keep company/role briefs at hand during calls, and practice interviews and technical challenges.

> **User Guide:** See the full [User Manual (docs/USER_MANUAL.md)](docs/USER_MANUAL.md) for walkthroughs, stage definitions, data layout, and troubleshooting.

## Key Features

- **15-Stage Pipeline with Icons & Colors:** visual funnel covering pre-application, waiting, active interview stages, paused processes (`on_hold`), closures, and non-destructive `30+ days no-response` (`ghosted`) detection.
- **Filtering, Search & Sorting:** combine filters by stage, group, profile focus, source, and pending reminders; instant search by company/role/notes; sort by stage, application date, last activity, next action due, score, or company.
- **Audited Manual Stage Transitions:** update any application's stage with contextual comments, rejection reasons, learnings, and follow-up reminders stored in an immutable `history[]` timeline.
- **Quick Entry & Agent Compatibility:** add opportunities via UI or AI agents against the same human-readable YAML store (`applications/tracker.yaml`).
- **Searchable Application Q&A Bank (`application_qa`):** store answers submitted in application forms (salary expectations, availability, motivation, domain fit) and search/copy them across all applications.
- **Active Interview & Technical Practice:** per-opportunity interview preparation (compatible with `run-interview-practice`), technical/architecture practice checklists, bilingual STAR story bank (EN/ES), and stage-specific playbooks.
- **Instant Bilingual UI (EN / ES):** one-click language switcher so you can prepare and run interviews seamlessly in English or Spanish.
- **Privacy by Design:** zero personal data lives in this repository. Local data is loaded via `CAREER_DATA_DIR` from `.env` (gitignored), with an anonymized demo dataset in `data/sample/`.

## Architecture

- **Backend (`backend/`):** Python 3.11+ + FastAPI + Pydantic v2 + pytest using **lightweight hexagonal architecture** (`domain/`, `application/`, `infrastructure/`) behind an `OfferRepository` port (atomic YAML adapter first, SQLite-ready).
- **Frontend (`frontend/`):** Vite + React 19 + TypeScript + Tailwind CSS v4 + TanStack Query v5 + Zod + Vitest.
- **AI-Assisted Engineering (`.agents/skills/`):** includes 22 curated agent skills for Python, API design, React/TypeScript, Tailwind, TanStack Query, Zod, Vitest, TDD, accessibility, security, and interview practice.

## Running Locally

### 1. Prerequisites
- Python 3.11+ (`uv` recommended, or standard `venv`)
- Node.js 20+ and npm

### 2. Configure Environment

```bash
cp .env.example .env
# Optional: set CAREER_DATA_DIR in .env to your private data folder (defaults to ./data/sample)
```

### 3. Install Dependencies

```bash
# Backend
cd backend
uv venv .venv
uv pip install --python .venv/bin/python -e ".[dev]"
cd ..

# Frontend
cd frontend
npm install
cd ..
```

### 4. Start Backend + Frontend (One Command)

```bash
./scripts/dev.sh
# or:
make dev
```

- **Dashboard UI:** http://127.0.0.1:5173
- **API Docs (OpenAPI):** http://127.0.0.1:8000/docs

### 5. Run Verification Suite

```bash
make test
# Runs backend pytest, frontend tsc --noEmit, and frontend vitest run
```

## Documentation

- **User Manual (living guide):** [docs/USER_MANUAL.md](docs/USER_MANUAL.md)
- **Requirements & Roadmap:** [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md)
- **Architecture Decisions:** [DECISIONS.md](DECISIONS.md)
- **Operational Status:** [STATUS.md](STATUS.md)
