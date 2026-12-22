# Career Command Center — User Manual

> **Living document:** This manual is updated in the same PR whenever user-facing behavior changes (enforced via `scripts/check_user_manual.sh`, CI, and `AGENTS.md`).

---

## 1. Overview

**Career Command Center** is a local-first, bilingual (**EN / ES**) dashboard for managing job applications from first discovery through offer acceptance, keeping reusable screening Q&A answers ready, and preparing for active interviews.

All personal data stays outside this repository in the folder configured via `CAREER_DATA_DIR` in `.env`. By default, the app loads the anonymized demo dataset under `data/sample/`.

---

## 2. Quick Start

### Prerequisites
- **Python 3.11+** (with [`uv`](https://docs.astral.sh/uv/) or `venv`)
- **Node.js 20+** and **npm**

### First-Time Setup

```bash
# 1. Configure environment (defaults to ./data/sample; point to your private data folder if desired)
cp .env.example .env

# 2. Install backend dependencies
cd backend
uv venv .venv
uv pip install --python .venv/bin/python -e ".[dev]"
cd ..

# 3. Install frontend dependencies
cd frontend
npm install
cd ..
```

### Starting & Stopping the App (One Command)

```bash
./scripts/dev.sh
# or:
make dev
```

- **Frontend UI:** http://127.0.0.1:5173
- **Backend API & OpenAPI docs:** http://127.0.0.1:8000/docs
- `make dev` automatically stops any previous or stale local backend/frontend process already using the configured ports (`API_PORT` / `FRONTEND_PORT`) before starting fresh.
- Press `Ctrl+C` to stop both backend and frontend cleanly, or run `make down` (`./scripts/down.sh`) from another terminal to stop running local servers.

---

## 3. Switching Language (`EN | ES`)

Use the **EN | ES** toggle in the top-right corner of the header to switch the entire interface immediately without reloading the page:
- Your choice is saved in `localStorage` (`ccc.locale`) and restored automatically on future visits.
- Stage names, KPIs, column headers, empty states, and accessibility labels update instantly so you can switch seamlessly between English and Spanish interviews.

---

## 4. Pipeline Overview, Stage Counters & Filtering

The top KPI strip summarizes your pipeline across four stage groups — click any KPI card (`Active`, `Waiting`, `Pre-Apply`, `Closed`) to filter immediately by that group, or click **Total** to clear stage/group filters:
- **Total** — all tracked opportunities
- **Active** — ongoing interview loops and offers (`recruiter`, `technical`, `architecture`, `final`, `offer`)
- **Waiting** — submitted or paused applications (`applied`, `viewed`, `ghosted`, `on_hold`)
- **Pre-Apply** — saved or in-progress applications (`saved`, `preparing`)
- **Closed** — completed outcomes (`accepted`, `rejected`, `withdrawn`, `closed`)

### Stage Filter Strip (Counters, Stage Guide & 1-Click Filtering)
- Every stage pill shows its **icon, localized label, and live count** across your dataset (hover any pill to see its usage hint).
- By default, only stages with **count > 0** are shown to keep the workspace focused. Click **Show all 15 stages** (**Mostrar los 15 estados**) to inspect zero-count stages at any time.
- Hover or focus **Filter by Stage** (**Filtrar por estado**) to view a compact tooltip explaining multi-select stage filtering and the stage guide without cluttering the dashboard.
- Click **Stage guide** (**Guía de estados**) to expand a quick bilingual reference explaining when to use each of the 15 stages.
- Click one or more stage pills to filter the opportunities list immediately (click again to deselect).
- Click the **30d+ no response** pill (when > 0) to isolate stale applications in `applied` or `viewed`.

### Combinable Search & Filter Bar
- **Instant Search (Accent-Insensitive):** filters across company, role, company summary, private notes, location, and next action ignoring accents and diacritics (e.g., searching `solaris` matches `Soláris`; also applies across Q&A Bank and STAR Evidence search; press `Esc` or click the single **Clear search** (**Limpiar búsqueda**) button inside the field to clear; focus stays in the field so you can keep typing).
- **Profile Focus & Source:** filter by any `profile_focus` or `source` present in your tracker.
- **Date Range (`From` / `To`):** filter by application date (falling back to `last_activity_at`).
- **Reminders toggle:** show only opportunities with an active `next_action` or `next_action_due`.
- **Clear filters (fixed slot + active counter):** stays anchored in a fixed position (preventing table layout shifts) with a live badge showing the count of applied filters; hover or focus the button to inspect the exact list of currently applied filters, and click to reset in one step.

### Official 15-Stage Reference

| Group | Code | English Label | Spanish Label | Meaning |
|---|---|---|---|---|
| **Pre-Apply** | `saved` | Saved | Guardada | Bookmarked opportunity pending decision |
| | `preparing` | Preparing | Preparando | Tailoring CV variant or answers |
| **Waiting** | `applied` | Applied | Aplicada | Submitted within normal window (≤30 days) |
| | `viewed` | CV Viewed | CV visto / leído | Application or CV viewed on job board/ATS |
| | `ghosted` | No Response (30d+) | Sin respuesta (+30d) | Exceeded 30 days with no response |
| | `on_hold` | On Hold | En pausa | Temporarily paused with a follow-up date |
| **Active** | `recruiter` | Recruiter / Screening | Recruiter / Screening | HR/scout screening call |
| | `technical` | Technical / Challenge | Técnica / Prueba | Technical interview, live coding, or take-home |
| | `architecture` | Architecture / Manager | Arquitectura / Manager | System design or Hiring Manager round |
| | `final` | Final / Cultural | Final / Cultural | Final team/leadership round |
| | `offer` | Offer Received | Oferta recibida | Proposal or negotiation |
| **Closed** | `accepted` | Accepted | Aceptada | Offer accepted / signed |
| | `rejected` | Rejected | Rechazada | Rejected by company |
| | `withdrawn` | Withdrawn | Retirada por mí | Withdrawn or skipped by candidate |
| | `closed` | Role Closed | Vacante cerrada | Position filled or cancelled |

---

## 5. Opportunities List, Sorting & External Links

- Each row displays **Company & Role**, **Stage** (icon + color + localized label), **Focus & Location**, **Last Activity**, **Next Action**, and **Score**.
- **Multi-Column Sorting:** Click any sortable table header (**Company & Role**, **Stage**, **Last Activity**, **Next Action**, **Score**) or use the **Sort by** selector + **ASC / DESC** toggle above the table (also supports **Application date**). Missing values (such as unscored opportunities or missing due dates) always stay at the bottom regardless of sort direction.
- **30d+ No-Response Badge:** Opportunities in `applied` or `viewed` whose `last_activity_at` is more than 30 days old are automatically flagged non-destructively with a `30d+ stale` / `Sin respuesta +30d` badge.
- **External Link Fallback:** When an opportunity has a valid `http(s)` URL, a clickable icon appears next to the company name using this fallback order:
  1. `official_url` (job posting icon)
  2. First entry of `source_urls` (job posting icon)
  3. `company_url` (globe icon)
  - If no link icon appears, the entry in `tracker.yaml` currently has no URL recorded (common for opportunities imported from confirmation emails).
- **Keyboard & Responsive Access:** The table container is keyboard-focusable (`Tab` + arrow keys to scroll) and collapses into readable stacked cards on narrow screens.

---

## 6. Manual Stage Transitions, 30d+ Ghosted & Reminders

### Updating an Opportunity's Stage (Audited Timeline)
- Click **Stage** (**Estado**) on any row to open the **Update Stage** dialog (`Esc` or backdrop click to close).
- Pick the new stage, optionally edit the **Change date (optional)** (**Fecha del cambio (opcional)**, defaulted to today so you can backdate rejections or email updates accurately), add an optional comment, and update **Next action** + **Reminder due date**.
- When transitioning to a closed stage (`rejected`, `withdrawn`, `closed`), extra fields appear to record **Rejection / closure reason** and **Learnings**.
- Every transition atomically updates `tracker.yaml` (using an exclusive file lock) and appends an immutable entry to `history[]` with `source: "manual"`.

### 30d+ No-Response (`ghosted`) Workflow
- Stale applications (`applied` or `viewed` with >30 days since `last_activity_at`) are never mutated silently on read.
- You can transition them explicitly via **Mark ghosted** on an individual row or **Mark 30d+ as Ghosted** (with confirmation) in the stage filter bar.

### Actionable Reminders (`FR-11`)
- Whenever any opportunity has a `next_action` or `next_action_due`, the **Actionable Reminders** strip highlights **Overdue** items in red and **Upcoming** items sorted by due date. Click any reminder card to jump straight to that company.

---

## 7. Quick Entry, Detail Sheet & Global Q&A Bank

### Adding a New Opportunity (`FR-05`)
- Click **New Opportunity** (**Nueva candidatura**) in the top bar.
- Enter company, role, initial stage, posting/company URLs, focus, CV variant, salary, notes, and an optional initial screening Q&A.
- Duplicate entries matching the same `dedupe_key` (`company::role::date`) are automatically prevented (`409 Conflict`).

### Interview-Ready Opportunity Detail Sheet (`FR-06`)
- Click any **company name** in the table to open its side drawer (keyboard focus is trapped inside dialogs, `Escape` closes only the topmost dialog, and focus returns to the trigger on close):
  - Edit or backfill missing **Official posting URL** and **Company page URL** (HTTP/S only), company summary, and private call notes. Unsaved note edits are preserved when adding or removing Q&A entries.
  - Inspect score breakdown, contacts, and the complete chronological `history[]` timeline.
  - Add, copy, or remove **Application Q&A** entries atomically (`POST`/`DELETE` per entry under exclusive file lock, stamped with your local calendar date).

### Global Searchable Application Q&A Bank (`FR-07`)
- Switch to the **Q&A Bank** (**Banco Q&A**) tab in the top navigation bar.
- Search across all past screening questions and answers by keyword, filter by tag pill, and copy any answer to the clipboard in one click.

---

## 8. Interview Prep, STAR Story Bank & Playbooks (`FR-08`, `FR-09`, `FR-10`)

Switch to the **Interview Prep** (**Prep. Entrevistas**) tab — or click **Practice** (**Practicar**) directly on any active-stage row (`recruiter`, `technical`, `architecture`, `final`, `offer`):
- **Active Process Practice (`FR-08`):** Copy a role-tailored mock interview prompt pre-configured for `run-interview-practice` in the active UI language (`EN` or `ES`).
- **Technical & Architecture Drills (`FR-08`):** Filter practice exercises by stack (`React / TS`, `Python / FastAPI`, `API / Hexagonal`, `HL7 / FHIR`, `SQL / Debugging`) with an integrated countdown timer (`15m`, `30m`, `45m`) and interactive checklist.
- **Bilingual STAR Story Bank (`FR-09`):** Search and filter verified claims loaded from `<CAREER_DATA_DIR>/master-cv/evidence-bank.yaml` (supports structured 4-part `star_en` / `star_es` **Situation, Task, Action, Result** entries with fallback for legacy claims; ships anonymized bilingual examples in `data/sample/master-cv/evidence-bank.yaml`).
- **Stage-Specific Playbooks (`FR-10`):** Concise bilingual checklists and smart questions to ask interviewers across **Recruiter**, **Technical / Live Coding**, **Architecture / System Design**, and **Final / Cultural & Negotiation**.

---

## 9. Pipeline Insights & External AI Assistant Sync

Switch to the **Insights & AI** (**Insights e IA**) tab to combine deterministic funnel analytics with external AI assistants (Antigravity, Codex, Claude Code):
- **One-Click Assistant Prompts (4 workflows):** Copy bilingual prompts pre-wired for the versioned `.agents/skills/career-assistant-sync/SKILL.md` skill directly against the local REST API (`http://127.0.0.1:8000/api/*`):
  1. **Discover Job Leads from Email Alerts:** Configure lookback days (`3d`–`30d`), optionally toggle the independent **Unread emails only** (`is:unread`) checkbox, and select target job boards (`LinkedIn`, `InfoJobs`, `Computrabajo`, `Indeed`, `Glassdoor`, `Tecnoempleo`) to scan alert emails, deduplicate against your tracker, and get a shortlist table with direct clickable links to open each posting detail.
  2. **Evaluate & Add Pasted Posting:** Paste the full job description after opening a link to compute a validated `0–100` fit score (plus 5-dimension breakdown), recommend `profile_focus` and `cv_variant`, and persist it via `POST /api/opportunities` or enrich an existing `saved` lead via `PATCH /api/opportunities/{id}`.
  3. **Sync Job Status Emails:** Detect application confirmations, interview invites, rejections, and pauses from recent emails and apply only approved stage transitions (`PATCH /api/opportunities/{id}/stage`).
  4. **Draft Application Form Answers:** Ground screening Q&A drafts in `GET /api/qa` and `GET /api/evidence` and save approved entries via `POST /api/opportunities/{id}/qa`.
  All assistant writes require your explicit approval and are audited in `history[]` with `source: "assistant_sync"`.
- **Follow-Up Priorities:** Highlights overdue reminders, active processes without recent activity, `30d+` stale waiting items, and upcoming follow-ups — click any item to open its detail sheet.
- **Conversion Breakdown:** Compares total applications, interviews reached, and interview rate (`%`) by **Profile Focus** and **CV Variant**.
- **Rejection Patterns, Learnings & Data Gaps:** Surfaces recurring rejection reasons, recent takeaways, and active/saved opportunities missing a posting URL or next action.
- See [docs/AI_INTEGRATION.md](AI_INTEGRATION.md) for the complete assistant sync workflow and the future standalone embedded AI (`FUT-01`) roadmap.

---

## 10. Data Storage & AI-Agent Compatibility

- Source of truth: `<CAREER_DATA_DIR>/applications/tracker.yaml` (schema v2).
- Writes are atomic (`temp file` + `fsync` + `os.replace`) with an exclusive file lock (`.tracker.yaml.lock`), preserving both top-level YAML metadata (`schema_version`, `sources`, `stage_catalog`) and any extra per-opportunity fields (such as `offer_summary` or agent-added keys) so both the web UI and AI agents can safely share the same file.
- Input validation enforces non-empty company/role/Q&A text, HTTP(S)-only URLs, unique opportunity IDs, and canonical duplicate detection (`company` + `role` + `date`).
- The frontend uses local system fonts with **zero external font/CDN requests** on page load, keeping the app 100% offline-friendly and local-first.
- Never commit `.env` or your private data directory into this repository.

---

## 11. Troubleshooting

| Symptom | Cause & Resolution |
|---|---|
| `Could not load opportunities` (`503 tracker_not_found`) | Verify `CAREER_DATA_DIR` in `.env` points to a directory containing `applications/tracker.yaml`, then click **Retry**. |
| `Backend virtualenv not found` when running `./scripts/dev.sh` | Run `cd backend && uv venv .venv && uv pip install --python .venv/bin/python -e ".[dev]"`. |
| Port `8000` or `5173` already in use | Run `make down` (`./scripts/down.sh`) to stop any stale local server — `make dev` also runs this automatically before startup. To use custom ports, override `API_PORT`, `FRONTEND_PORT`, and `VITE_API_URL` in `.env`. |
| Some rows have no link icon | Those entries have `official_url: null`, `source_urls: []`, and `company_url: null` in `tracker.yaml`. Click the company name to open the Opportunity Detail drawer and save a valid `http(s)` URL. |
