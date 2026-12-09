# STATUS — career-command-center

Updated: 2026-12-09 · Branch: `main` (PRs #1–#12 merged and live)

## Now
- **Full MVP (`FR-01`–`FR-12`, `NFR-01`–`NFR-06`) + Codex audit hardening + Insights & AI Hub + Email Opportunity Discovery + UX polish** merged and verified on `origin/main`.
- **Latest shipped improvements (PR #12):**
  - Validated `score` (`0–100` + 5 dimensions) persistence on `POST /api/opportunities` and `PATCH /api/opportunities/{id}`.
  - Interactive **Discover Job Leads from Email Alerts** card in `Insights & AI` with `3d/7d/14d/30d` lookback window + independent **Unread emails only** (`is:unread`) checkbox + toggleable job-board chips (`LinkedIn`, `InfoJobs`, `Computrabajo`, `Indeed`, `Glassdoor`, `Tecnoempleo`), paired with `.agents/skills/career-assistant-sync/SKILL.md`.
  - Zero-layout-shift fixed **Clear filters** slot with active filter counter + hover/focus tooltip listing applied filters, plus compact hover/focus tooltip on **Filter by Stage**.

## Done
- Merged PRs `#1`–`#12` via fast-forward into `main` (54 backend pytest tests + 5 frontend suites / 19 Vitest tests + `tsc --noEmit` + `vite build` + live `./scripts/dev.sh` smoke test verified).

## Next Action
1. Use the dashboard & `career-assistant-sync` skill in daily job-search loops (discover email alerts -> open link -> paste detail -> evaluate & persist with score -> sync status emails).
2. Capture real-world workflow feedback and prioritize next post-MVP increments (e.g., saved-leads quick triage inbox, interview notes templates, or `FUT-01` standalone embedded `AiProvider` with DeepSeek/Kimi/Ollama + optional `codex_cli`).

## Sources of Truth
- `docs/REQUIREMENTS.md` · `docs/USER_MANUAL.md` · `docs/AI_INTEGRATION.md` · `AGENTS.md` · `DECISIONS.md` · `data/sample/`
