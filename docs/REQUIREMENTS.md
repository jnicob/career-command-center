# Requirements Specification — Career Command Center

> Status: **Validated** (MVP implementation in progress).  
> Version: 1.2 · Date: 2026-12-03

---

## 1. Vision & Design Principles

- **Purpose:** Local-first command center to manage job applications end-to-end, reuse answers to recurring application form questions, keep company/role briefs at hand during calls, and practice interviews and technical assessments.
- **Privacy by Design (Open-Source Ready):** This repository contains only source code, documentation, agent skills, and an anonymized sample dataset under `data/sample/`. All real personal data lives outside git (loaded via `CAREER_DATA_DIR` in `.env`, gitignored).
- **AI-Agent Compatibility:** Initial persistence uses a human-readable, git-friendly YAML file (`applications/tracker.yaml`) behind an `OfferRepository` port so both the web dashboard and chat-based AI agents operate on the same source of truth (keeping `SqliteOfferRepository` trivial to add later).
- **Language Policy:** All repository documentation, code, comments, tests, and commits are written in **English**. The dashboard UI supports **English and Spanish (EN / ES)** with instant switching.

---

## 2. Official Pipeline Stages (15 Stages with Icons & Colors)

Every opportunity has a single `stage` mapped to a semantic Lucide icon, a color token, and localized EN/ES labels. The canonical 15-stage catalog lives in backend `domain/` as the single source of truth (exposed via `GET /api/stages`), and each opportunity's stage group (`pre_apply`, `waiting`, `active`, `closed`) is derived automatically from `stage` (keeping legacy `bucket` synchronized on write):

| Group | Code | Label (EN) | Label (ES) | Icon | Color | Usage / Rule |
|---|---|---|---|---|---|---|
| **Pre-Apply** | `saved` | Saved | Guardada | `bookmark` | `slate` | Saved or scored opportunity pending decision |
| | `preparing` | Preparing | Preparando | `file-edit` | `indigo` | Tailoring CV variant or answers before submitting |
| **Waiting** | `applied` | Applied | Aplicada | `send` | `blue` | Submitted, within normal window (≤30 days) |
| | `viewed` | CV Viewed | CV visto / leído | `eye` | `cyan` | Application/CV viewed on job board or ATS |
| | `ghosted` | No Response (30d+) | Sin respuesta (+30d) | `clock-alert` | `amber` | >30 days with no activity (auto-detected/suggested and manually editable) |
| | `on_hold` | On Hold | En pausa | `pause-circle` | `purple` | Temporarily paused with a follow-up date (e.g., resuming in January) |
| **Active** | `recruiter` | Recruiter / Screening | Recruiter / Screening | `phone` | `teal` | Direct call or outreach with HR / scout |
| | `technical` | Technical / Challenge | Técnica / Prueba | `code` | `emerald` | Technical interview, live coding, or take-home |
| | `architecture` | Architecture / Manager | Arquitectura / Manager | `layers` | `green` | System design or Hiring Manager / Tech Lead interview |
| | `final` | Final / Cultural | Final / Cultural | `award` | `lime` | Final round, team fit, leadership, or terms alignment |
| | `offer` | Offer Received | Oferta recibida | `sparkles` | `yellow` | Compensation proposal / negotiation |
| **Closed** | `accepted` | Accepted | Aceptada | `check-circle-2` | `green` | Offer accepted / signed |
| | `rejected` | Rejected | Rechazada | `x-circle` | `rose` | Rejected by company (capture reason & learnings) |
| | `withdrawn` | Withdrawn | Retirada por mí | `undo-2` | `orange` | Candidate withdrew or skipped before applying |
| | `closed` | Role Closed | Vacante cerrada | `archive` | `zinc` | Position filled or cancelled without interview |

---

## 3. Functional Requirements — MVP (Current Phase)

### Pipeline & Dashboard
- **FR-01 — Funnel Overview & KPIs:** Main view with summary counters by stage group (active, waiting, on hold, due/overdue reminders, closed) and visual badges displaying **icon + color + localized label**.
- **FR-02 — Filtering, Search & Sorting:**
  - Combinable filters by **stage** (single or multi-select), **stage group**, **date range** (`applied_at` / `last_activity_at`), **profile focus** (`fullstack`, `frontend`, `ai_platform`, `healthcare`, `fde`, `backend`, `functional_analyst`), **source**, and **pending reminders only**.
  - Instant search across **company**, **role**, **notes**, and **summary**.
  - **Sorting** (asc/desc) by **stage** (logical funnel order), **application date**, **last activity date**, **next action due date**, **score**, or **company name**.
- **FR-03 — Manual Stage Transitions with Audited Comments:**
  - Quick control on both list and detail views to change any opportunity's stage while entering a **related comment**.
  - When moving to a closed state (`rejected`, `withdrawn`, `closed`), allow recording **rejection reason** and **learnings**.
  - When moving to `on_hold` or active follow-up, allow setting/updating **next action** (`next_action`) and **reminder due date** (`next_action_due`).
  - Every transition appends an immutable entry to `history[]` (`at`, `from_stage`, `to_stage`, `event`, `comment`, `source: "manual"`).
- **FR-04 — Stale / No-Response Detection (30+ Days):**
  - Non-destructive domain rule computes `is_stale` and `days_since_activity` on read for opportunities in `applied` or `viewed` exceeding 30 days since `last_activity_at` (configurable threshold), without mutating YAML on read; surfaces a visual badge and an explicit quick action to transition them to `ghosted` (individually or in bulk with confirmation), audited in `history[]`.
- **FR-05 — Quick Entry Form:**
  - Fast modal/drawer to create new opportunities (company, role, URLs, date, profile focus, CV variant, initial stage, salary, notes, and initial application Q&A), with `dedupe_key` duplicate checks and full compatibility with entries added via AI chat to the same YAML file.

### Opportunity Detail & Application Q&A Bank
- **FR-06 — Interview-Ready Opportunity & Company Sheet:**
  - One-click detail view designed to keep open during calls: role/company summary, CV variant used, score & gaps, contacts (name, role, email, channel), consolidated links (official posting, job board, company page), active reminder (`next_action` + `next_action_due`), editable private notes, and full chronological timeline.
- **FR-07 — Searchable Application Q&A Bank (`application_qa`):**
  - Per opportunity: add, edit, and delete **Question + Answer + Tags + Date** entries captured from additional screening/application form questions (salary expectations, daily rate, notice period, language fluency, domain examples, motivation).
  - **Global Q&A Search View:** search and filter across **all** past application answers by keyword, tag, or company, with one-click copy to clipboard for reuse on recurring forms and quick review before recruiter calls.

### Interview Preparation & Active Practice
- **FR-08 — Active Process Practice Options:**
  - For every opportunity in an active stage (`recruiter`, `technical`, `architecture`, `final`, `offer`) — and from the dedicated Interviews section — provide direct actions to:
    - **Practice role-tailored interviews:** context brief + likely questions by role/focus + ready-to-run prompt/link for `run-interview-practice` and session notes tracking.
    - **Practice technical challenges / live coding / system design:** stack-filtered practice prompts and checklists (React/TS, Python/FastAPI, API/hexagonal architecture, HL7/FHIR, debugging/SQL) with optional timer and review notes.
- **FR-09 — Bilingual Dialogues & STAR Story Bank (EN / ES):**
  - Searchable, filterable bank of structured STAR stories (Situation, Task, Action, Result) grounded in `evidence-bank.yaml` and verified skills, available in both **English and Spanish**.
- **FR-10 — Stage-Specific Interview Playbooks:**
  - Concise, actionable tips and checklists per stage (**Recruiter/Screening**, **Technical/Live Coding**, **Architecture/System Design**, **Behavioral/Closing & Negotiation**), including smart questions to ask the interviewer.
- **FR-11 — Actionable Reminders / TODOs:**
  - Dedicated view/filter for scheduled `next_action` items sorted by `next_action_due`, highlighting overdue and upcoming follow-ups.

### Internationalization (i18n)
- **FR-12 — Bilingual UI (EN / ES) with Instant Language Switcher:**
  - Full dashboard interface localized in **English (`en`)** and **Spanish (`es`)** (navigation, labels, 15 stage names, filter controls, empty states, interview playbooks, and STAR story switcher).
  - Top-bar one-click toggle (`EN | ES`) with zero page reload, persisted in `localStorage` and defaulting cleanly to browser/configured locale so users can switch instantly depending on whether an interview is in English or Spanish.

---

## 4. Non-Functional Requirements

- **NFR-01 — Lightweight Hexagonal Backend:** Clean separation between `domain/` (pure models/enums/rules, zero FastAPI/YAML imports), `application/` (use cases + repository ports), and `infrastructure/` (atomic YAML persistence with file locking and metadata preservation + FastAPI routers/Pydantic DTOs).
- **NFR-02 — Swappable Persistence:** All reads/writes flow through `OfferRepository` so `SqliteOfferRepository` can be added later without changing `domain/` or `application/`.
- **NFR-03 — TDD & Automated Verification:** `pytest` (domain/use-case unit tests with `InMemoryOfferRepository` + FastAPI integration tests), `tsc --noEmit` with zero errors, and `vitest run` green.
- **NFR-04 — One-Command Local Startup:** Single script (`./scripts/dev.sh` or `Makefile`) to launch backend and frontend locally with hot reload.
- **NFR-05 — Security & Privacy:** No secrets or PII in git; `.env` + `CAREER_DATA_DIR` support; CORS restricted to `localhost`/`127.0.0.1`; strict Pydantic and Zod boundary validation.
- **NFR-06 — Accessibility & UX:** Full keyboard operability for filters/modals, WCAG AA contrast on stage badges (always icon + text, never color alone), clean desktop-first responsive layout.

---

## 5. Future Roadmap (Post-MVP)

- **FUT-01 — Embedded Autonomous AI Integration (TODO — Future Independent Mode):**
  - Goal: make Career Command Center fully self-contained with built-in AI via a hexagonal `AiProvider` port (`openai_compatible` for cost-effective APIs such as DeepSeek, Kimi/Moonshot, OpenRouter, OpenAI, or local Ollama; plus optional `codex_cli` read-only adapter) with PII redaction before cloud calls.
  - Current interim approach: operate external AI assistants (Antigravity, Codex, Claude Code) against the local REST API using the versioned `.agents/skills/career-assistant-sync/SKILL.md` skill and deterministic `/api/insights`.
- **FUT-02 — Related Email Search & Sync (Gmail):**
  - Immediate workflow via external assistant (e.g., Antigravity with Gmail plugin + `career-assistant-sync` skill calling local REST APIs with explicit user confirmation).
  - Optional built-in OAuth (`gmail.readonly`) adapter deferred until embedded autonomous mode is prioritized.
- **FUT-03 — SQLite Adapter (`SqliteOfferRepository`) [Deferred / On Hold]:**
  - Deferred because atomic YAML + `flock` + non-destructive merge meets current personal-scale latency and git-diff needs without extra sync overhead; `OfferRepository` port remains SQLite-ready if volume grows past ~1,000+ records.
- **FUT-04 — Open-Source Release Polish:** GitHub Actions CI (`pytest`, `tsc`, `vitest` on `data/sample/`), architecture diagram, MIT license, `SECURITY.md`, and `CONTRIBUTING.md`.
