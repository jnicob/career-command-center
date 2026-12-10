# Career Command Center

[![CI](https://github.com/jnicob/career-command-center/actions/workflows/ci.yml/badge.svg)](https://github.com/jnicob/career-command-center/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python 3.11+](https://img.shields.io/badge/Python-3.11%2B-3776AB.svg)](backend/pyproject.toml)
[![React 19 + TypeScript](https://img.shields.io/badge/Frontend-React%2019%20%2B%20TS-0369A1.svg)](frontend/package.json)

Local-first, open-source command center to track job applications end-to-end, reuse answers to recurring screening questions, analyze funnel conversion, prepare for interviews, and sync updates safely with external AI assistants via REST APIs.

> **Quick Links:** [User Manual](docs/USER_MANUAL.md) · [AI Assistant & Email Sync Guide](docs/AI_INTEGRATION.md) · [Requirements & Roadmap](docs/REQUIREMENTS.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

## Key Features

- **15-Stage Pipeline with Icons, Colors & Hints:** visual funnel covering pre-apply, waiting, active interview loops, paused processes (`on_hold`), closures, non-destructive `30+ days no-response` (`ghosted`) detection, and a collapsible bilingual Stage Guide.
- **Stage Counters, Filtering & Multi-Column Sorting (`FR-02`):** displays populated stages (`count > 0`) by default with a one-click toggle for all 15 stages, clickable KPI group cards, accent-insensitive instant search, profile focus, source, date range, reminders toggle, and `aria-sort` column sorting.
- **Audited Manual Stage Transitions & Reminders (`FR-03`, `FR-04`, `FR-11`):** update stages with an optional editable change date (`changed_at`), comments, rejection reasons, learnings, and follow-up dates recorded in an immutable `history[]` timeline, plus overdue/upcoming reminders strip.
- **Quick Entry, Interview-Ready Detail Drawer & Global Q&A Bank (`FR-05`, `FR-06`, `FR-07`):** create opportunities with canonical duplicate detection (`409`), edit URLs/summary/notes with draft protection, manage per-opportunity Q&A atomically, and search/copy past screening answers in one click.
- **Interview Prep Hub, Bilingual STAR Bank & Playbooks (`FR-08`, `FR-09`, `FR-10`):** role-tailored mock interview prompts (`run-interview-practice`), stack-filtered technical drills with countdown timer (`15m`/`30m`/`45m`), 4-part bilingual STAR story bank from `evidence-bank.yaml`, and stage-specific playbooks.
- **Pipeline Insights & External AI Assistant Sync:** deterministic funnel analytics (`GET /api/insights`) plus one-click prompts and a portable [`.agents/skills/career-assistant-sync/SKILL.md`](.agents/skills/career-assistant-sync/SKILL.md) skill for Antigravity (with Gmail plugin), Codex, or Claude Code.
- **Instant Bilingual UI (`EN | ES`) & Offline-First (`FR-12`):** one-click language switcher persisted in `localStorage`, zero external font requests, accessible focus-trapped modals/drawers, and strict privacy by design (`CAREER_DATA_DIR` outside git).

## Architecture

```mermaid
flowchart LR
  UI["Bilingual React + TS UI\n(Vite, Tailwind v4, TanStack Query, Zod)"]
  AI["External AI Assistant\n(Antigravity / Codex / Claude Code\nvia career-assistant-sync skill)"]
  API["FastAPI Infrastructure\n(REST DTOs, Loopback CORS, Error Contract)"]
  APP["Application Layer\n(Use Cases + OfferRepository / EvidenceRepository Ports)"]
  DOM["Pure Domain Layer\n(15 Stages, Opportunity Rules, Zero Framework Imports)"]
  YAML["CAREER_DATA_DIR (outside git)\ntracker.yaml + evidence-bank.yaml\n(Atomic os.replace + flock + non-destructive merge)"]

  UI -->|HTTP / JSON| API
  AI -->|Approved REST calls\nsource: assistant_sync| API
  API --> APP
  APP --> DOM
  APP --> YAML
```

- **Backend (`backend/`):** Python 3.11+ + FastAPI + Pydantic v2 + pytest using **lightweight hexagonal architecture** (`domain/`, `application/`, `infrastructure/`).
- **Frontend (`frontend/`):** Vite + React 19 + TypeScript + Tailwind CSS v4 + TanStack Query v5 + Zod + Vitest.
- **AI-Assisted Engineering (`.agents/skills/`):** includes 23 curated agent skills covering Python, API design, TypeScript/React, Tailwind, TanStack Query, Zod, Vitest, TDD, accessibility, security, interview practice, and external assistant API sync.

## Running Locally

### 1. Prerequisites
- Python 3.11+ (`uv` recommended, or standard `venv`)
- Node.js 20+ and npm

### 2. Configure Environment

```bash
cp .env.example .env
# Defaults to ./data/sample for instant demo.
# Point CAREER_DATA_DIR in .env to your private local folder when ready.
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

### 4. Start & Stop Backend + Frontend (One Command)

```bash
./scripts/dev.sh
# or:
make dev

# Stop any running local backend/frontend processes:
make down
```

- **Dashboard UI:** http://127.0.0.1:5173
- **API Docs (OpenAPI):** http://127.0.0.1:8000/docs
- `make dev` automatically stops any previous local instance holding the configured ports before starting fresh.

### 5. Run Verification Suite

```bash
make test
# Runs backend pytest, frontend tsc --noEmit, and frontend vitest run

make check-docs
# Verifies docs/USER_MANUAL.md stays synchronized with user-facing changes
```

## Documentation

- **User Manual (living guide):** [docs/USER_MANUAL.md](docs/USER_MANUAL.md)
- **AI Assistant & Email Sync Guide:** [docs/AI_INTEGRATION.md](docs/AI_INTEGRATION.md)
- **Requirements & Post-MVP Roadmap:** [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md)
- **Architecture Decisions:** [DECISIONS.md](DECISIONS.md)
- **Operational Status:** [STATUS.md](STATUS.md)
- **Contributing:** [CONTRIBUTING.md](CONTRIBUTING.md)
- **Security & Privacy:** [SECURITY.md](SECURITY.md)
- **License:** [MIT](LICENSE)
