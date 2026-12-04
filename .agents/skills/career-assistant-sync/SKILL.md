---
name: career-assistant-sync
description: Use when syncing job application emails, triaging new postings, updating stages, adding screening Q&A, or enriching opportunity records against a running Career Command Center API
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
| Create new opportunity | `POST /api/opportunities` | Returns `201`; `409` on canonical duplicate; set `source: "assistant_sync"` |
| Update stage (audited) | `PATCH /api/opportunities/{id}/stage` | Appends `history[]`; set `source: "assistant_sync"` |
| Update URLs / notes / summary | `PATCH /api/opportunities/{id}` | Partial update; URLs must be `http://` or `https://` |
| Append Q&A atomically | `POST /api/opportunities/{id}/qa` | Appends one entry safely without overwriting concurrent edits |

## Standard Workflows

### 1. Email-to-Pipeline Sync (e.g., Gmail → Career Command Center)

1. Confirm `GET ${API_BASE_URL}/api/health` succeeds.
2. Fetch current records via `GET ${API_BASE_URL}/api/opportunities?limit=500`.
3. Search the user's connected email tool (such as the Gmail plugin in Antigravity or a local mail export) for recent application confirmations, interview invitations, rejections, or hiring pauses.
4. Match each email to an existing opportunity by company + role, or mark it as a candidate new opportunity.
5. Present a proposal table with: **Action (`update_stage` / `create` / `add_note`)**, **Company & Role**, **Current → Proposed Stage**, **Comment**, and **Email date/subject**.
6. Wait for explicit user approval (all or selected rows).
7. Execute ONLY the approved mutations with `"source": "assistant_sync"` and report HTTP status + updated IDs.

### 2. Adding or Enriching a New Job Posting

1. Search `GET ${API_BASE_URL}/api/opportunities?q=<company>` to avoid duplicates.
2. Fetch `GET ${API_BASE_URL}/api/evidence` to recommend the strongest `profile_focus` and `cv_variant`.
3. Present the proposed payload (including validated `http(s)` `official_url`, concise `company_summary`, and suggested `next_action`) and wait for approval.
4. Submit `POST ${API_BASE_URL}/api/opportunities` with `"source": "assistant_sync"`.

### 3. Drafting & Storing Application Form Answers (`application_qa`)

1. Query `GET ${API_BASE_URL}/api/qa` for similar past answers and `GET ${API_BASE_URL}/api/evidence` for verified metrics/projects.
2. Draft concise answers in the posting's language (EN or ES) without fabricating experience.
3. After user approval, persist each answer via `POST ${API_BASE_URL}/api/opportunities/{id}/qa`.

## Example Verified Mutation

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

## Red Flags — Stop Immediately

- Sending any `POST` / `PATCH` / `DELETE` before the user has reviewed and approved the proposal table.
- Editing `tracker.yaml` directly with a script when the FastAPI backend is running.
- Ignoring a `409 duplicate_opportunity` or `422 validation_error` response instead of reporting it clearly.
- Writing personal emails or private notes into git-tracked repository documentation.
