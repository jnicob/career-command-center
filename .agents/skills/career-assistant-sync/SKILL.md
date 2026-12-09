---
name: career-assistant-sync
description: Use when discovering job leads from email alerts (LinkedIn, InfoJobs, Computrabajo, Indeed, Glassdoor, Tecnoempleo), syncing job application status emails, evaluating and scoring pasted postings, updating stages, adding screening Q&A, or enriching opportunity records against a running Career Command Center API
---

# Career Command Center — External AI Assistant Sync

Operate a running local Career Command Center backend (`API_BASE_URL`, default `http://127.0.0.1:8000`) from any AI assistant (Antigravity, Codex, Claude Code, or CLI agent) without bypassing domain validation or file locking.

## Core Rules

1. **Always use the HTTP API when the backend is running:** never hand-edit `tracker.yaml` directly while the dashboard is active. The API enforces `LOCK_EX` atomic writes, non-destructive merging of unknown fields, canonical duplicate detection, HTTP(S) URL checks, and immutable `history[]` auditing.
2. **Never mutate without explicit user confirmation:** every sync, stage transition, opportunity creation, or Q&A addition MUST first present a clear summary table to the user and wait for explicit approval before sending any `POST`, `PATCH`, or `DELETE` request.
3. **Always tag assistant writes:** set `"source": "assistant_sync"` on `POST /api/opportunities` and `PATCH /api/opportunities/{id}/stage` so the timeline distinguishes manual UI edits from assistant-assisted updates.
4. **Evidence integrity & privacy:** never invent unverified candidate experience when drafting `application_qa` answers (ground exclusively in `GET /api/qa` and `GET /api/evidence`), and never copy personal emails, phone numbers, or private notes into any git-tracked repository file.

## API Contract Reference (`API_BASE_URL=http://127.0.0.1:8000`)

| Purpose | Method & Path | Notes |
|---|---|---|
| Verify backend health | `GET /api/health` | Must return `{"status":"ok"}` before starting |
| List all 15 official stages | `GET /api/stages` | Canonical codes (`saved`..`closed`) + descriptions |
| List current opportunities | `GET /api/opportunities?limit=500` | Supports `stage`, `group`, `q`, `stale_only`, `sort_by` |
| Read funnel insights & gaps | `GET /api/insights` | Follow-up priorities, rejection patterns, missing URLs |
| Inspect full opportunity | `GET /api/opportunities/{id}` | Contacts, Q&A, timeline, private notes |
| Search reusable Q&A bank | `GET /api/qa?q=&tag=&company=` | Reuse past screening answers |
| Read verified STAR evidence | `GET /api/evidence?q=&tech=` | Grounded claims from `evidence-bank.yaml` |
| Create new opportunity | `POST /api/opportunities` | Returns `201`; `409` on canonical duplicate; accepts optional `score` (`0-100`); set `source: "assistant_sync"` |
| Update stage (audited) | `PATCH /api/opportunities/{id}/stage` | Appends `history[]`; set `source: "assistant_sync"` |
| Update URLs / notes / score | `PATCH /api/opportunities/{id}` | Partial update; URLs must be `http://` or `https://`; accepts optional `score` (`0-100`) |
| Append Q&A atomically | `POST /api/opportunities/{id}/qa` | Appends one entry safely without overwriting concurrent edits |

## Standard Workflows

### 1. Discover Job Opportunities from Email Alerts (LinkedIn, InfoJobs, Computrabajo, ...)

Use this workflow when the user wants to find **new potential opportunities** inside job-alert or recruiter emails before opening and evaluating the full job descriptions.

1. Confirm `GET ${API_BASE_URL}/api/health` succeeds.
2. Fetch `GET ${API_BASE_URL}/api/opportunities?limit=500` (to avoid duplicates) and `GET ${API_BASE_URL}/api/evidence` (to gauge quick profile fit).
3. Search the user's connected email tool (e.g., Gmail plugin in Antigravity) over the requested window (default: last 7 days; optionally combined with `is:unread` when the user enables "Unread emails only") using targeted queries for job boards and recruiter alerts:
   - Example Gmail query: `newer_than:7d (from:(linkedin OR infojobs OR computrabajo OR indeed OR glassdoor OR tecnoempleo) OR subject:("job alert" OR "alerta de empleo" OR "nuevas ofertas" OR "oportunidad" OR "vacante"))`
   - Combined with unread filter: `newer_than:7d is:unread (from:(linkedin OR infojobs OR computrabajo OR indeed OR glassdoor OR tecnoempleo) OR subject:("job alert" OR "alerta de empleo" OR "nuevas ofertas" OR "oportunidad" OR "vacante"))`
4. Parse individual job listings from alert digests and recruiter messages:
   - Extract **Portal**, **Company**, **Role**, **Location / Modality**, **Email Date**, and the **direct clickable URL** to view the posting detail (prefer canonical posting URLs like `https://www.linkedin.com/jobs/view/...`, `https://www.infojobs.net/...`, or the original email link if behind a portal redirect; never fabricate or truncate URLs).
   - Filter out listings already tracked in `GET /api/opportunities` (same company + role) and obvious mismatches.
5. Present a **numbered shortlist table** so the user can inspect and click directly into each posting:
   - Columns: `#`, **Portal**, **Company**, **Role**, **Location / Modality**, **Email Date**, **Quick Fit Note**, and **Posting Link** (clickable markdown link).
6. **Do NOT mutate yet.** Offer two explicit next actions:
   - **Evaluate pasted detail:** The user clicks one or more links, copies and pastes the full job description, and the assistant runs Workflow 3 to score (`0-100` + 5 dimensions) and save it.
   - **Quick-save leads:** The user picks row numbers to save immediately as `stage: "saved"` with `official_url` and `source: "assistant_sync"` so they appear in the dashboard's Saved queue for later review.

### 2. Email-to-Pipeline Status Sync (e.g., Gmail → Career Command Center)

1. Confirm `GET ${API_BASE_URL}/api/health` succeeds.
2. Fetch current records via `GET ${API_BASE_URL}/api/opportunities?limit=500`.
3. Search the user's connected email tool (such as the Gmail plugin in Antigravity or a local mail export) for recent application confirmations, interview invitations, rejections, or hiring pauses.
4. Match each email to an existing opportunity by company + role, or mark it as a candidate new opportunity.
5. Present a proposal table with: **Action (`update_stage` / `create` / `add_note`)**, **Company & Role**, **Current → Proposed Stage**, **Comment**, and **Email date/subject**.
6. Wait for explicit user approval (all or selected rows).
7. Execute ONLY the approved mutations with `"source": "assistant_sync"` and report HTTP status + updated IDs.

### 3. Evaluating, Scoring & Adding a Pasted Job Posting

1. Search `GET ${API_BASE_URL}/api/opportunities?q=<company>` to avoid duplicates (or locate an already `saved` lead to enrich).
2. Fetch `GET ${API_BASE_URL}/api/evidence` to evaluate fit honestly without inventing experience and recommend the strongest `profile_focus` and `cv_variant`.
3. Compute a transparent `0-100` fit score matching the API schema (`total`, `experience`, `stack`, `seniority`, `conditions`, `strategic_interest`) plus a concise `company_summary` and `next_action`.
4. Present the proposed payload (validated `http(s)` `official_url`, score breakdown, `stage: "saved"` or `"applied"`, `profile_focus`, `cv_variant`, summary) and wait for explicit approval.
5. Persist via `POST ${API_BASE_URL}/api/opportunities` with `"source": "assistant_sync"` and `score` (or enrich an existing `saved` lead via `PATCH ${API_BASE_URL}/api/opportunities/{id}`).

### 4. Drafting & Storing Application Form Answers (`application_qa`)

1. Query `GET ${API_BASE_URL}/api/qa` for similar past answers and `GET ${API_BASE_URL}/api/evidence` for verified metrics/projects.
2. Draft concise answers in the posting's language (EN or ES) without fabricating experience.
3. After user approval, persist each answer via `POST ${API_BASE_URL}/api/opportunities/{id}/qa`.

## Example Verified Mutations

### Transition Stage (`PATCH /api/opportunities/{id}/stage`)

```bash
curl -sS -X PATCH "http://127.0.0.1:8000/api/opportunities/2026-12-01-acme-health-interoperability-engineer/stage" \
  -H "Content-Type: application/json" \
  -d '{
    "to_stage": "architecture",
    "comment": "System design round scheduled via email",
    "next_action": "Review HL7/FHIR architecture STAR story",
    "next_action_due": "2026-12-08",
    "update_next_action": true,
    "source": "assistant_sync"
  }'
```

### Save Evaluated Posting with Fit Score (`POST /api/opportunities`)

```bash
curl -sS -X POST "http://127.0.0.1:8000/api/opportunities" \
  -H "Content-Type: application/json" \
  -d '{
    "company": "MedFlow Labs",
    "role": "Senior Backend Engineer",
    "stage": "saved",
    "profile_focus": "healthcare",
    "cv_variant": "healthcare",
    "official_url": "https://www.linkedin.com/jobs/view/1234567890/",
    "company_summary": "Digital health backend platform.",
    "next_action": "Tailor CV and submit application",
    "source": "assistant_sync",
    "score": {
      "total": 86,
      "experience": 90,
      "stack": 85,
      "seniority": 88,
      "conditions": 82,
      "strategic_interest": 85
    }
  }'
```

## Red Flags — Stop Immediately

- Sending any `POST` / `PATCH` / `DELETE` before the user has reviewed and approved the proposal table.
- Editing `tracker.yaml` directly with a script when the FastAPI backend is running.
- Ignoring a `409 duplicate_opportunity` or `422 validation_error` response instead of reporting it clearly.
- Writing personal emails or private notes into git-tracked repository documentation.
