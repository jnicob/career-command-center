# STATUS — career-command-center

Updated: 2026-12-22 · Branch: `main` (ready to switch repository visibility to public)

## Now
- **Full MVP (`FR-01`–`FR-12`, `NFR-01`–`NFR-06`) + Codex audit hardening + Insights & AI Hub + Email Opportunity Discovery + UX & DX polish** verified on `main`.
- **Latest shipped improvements:**
  - Opportunity search shows a single clear button (removed the duplicate native browser one) and keeps focus in the field after clearing.
  - Optional editable stage-change date (`changed_at`) on `PATCH /api/opportunities/{id}/stage` and in the **Update Stage** modal (defaults to today; allows accurate backdating of email rejections/updates).
  - Accent/diacritic-insensitive search across opportunities (`GET /api/opportunities?q=`), Q&A Bank (`GET /api/qa`), and STAR Evidence (`GET /api/evidence`).
  - Added `make down` (`scripts/down.sh`) and automatic stale-port cleanup before startup in `scripts/dev.sh`.
  - Completed pre-public privacy & security audit (zero personal data, secrets, or `.env` in tracked files or git history).

## Done
- 57 backend pytest tests + 6 frontend suites / 22 Vitest tests + `tsc --noEmit` + `vite build` + `docs/USER_MANUAL.md` check passing.

## Next Action
1. Switch GitHub repository visibility to **Public** and add topics, social preview / dashboard screenshot, and a `v0.1.0` GitHub Release.
2. Continue using the dashboard & `career-assistant-sync` skill in daily job-search loops and prioritize post-MVP increments (e.g., saved-leads quick triage inbox, interview notes templates, or `FUT-01` standalone embedded `AiProvider`).

## Sources of Truth
- `docs/REQUIREMENTS.md` · `docs/USER_MANUAL.md` · `docs/AI_INTEGRATION.md` · `AGENTS.md` · `DECISIONS.md` · `data/sample/`
