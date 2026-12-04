# STATUS — career-command-center

Updated: 2026-12-04 · Branch: `fix/audit-frontend-a11y-ux-polish` (stacked PRs #1 → #9)

## Now
- **Full MVP (`FR-01`–`FR-12`, `NFR-01`–`NFR-06`) + complete Codex cross-audit hardening (all P0/P1/P2 findings + UX hints + SVG favicon)** implemented in TDD across 9 clean stacked PRs on `jnicob/career-command-center`.
- All verification gates green (**51 backend pytest tests**, **18 frontend Vitest tests**, **`tsc --noEmit` 0 errors**, **`vite build` clean**, **`scripts/check_user_manual.sh` OK**, and live `./scripts/dev.sh` smoke test verified).
- Ready to merge stacked PRs #1 → #9 in order on GitHub and start post-MVP roadmap (`FUT-01`–`FUT-04`).

## Done
- **PRs #1–#7:** hexagonal FastAPI backend + bilingual Vite/React/TS frontend, living English User Manual + CI sync guard, stage counters & combinable FR-02 filters/sorting, audited stage transitions + `30d+` ghosted + reminders, quick-entry + detail drawer + global Q&A bank, and Interview Prep hub (mock prompts, drills + timer, STAR bank, stage playbooks).
- **PR #8 (`fix/audit-backend-integrity-and-security`):** non-destructive YAML field merging, strict trimmed & HTTP(S) validation, explicit `apply_all` ghosted scope, atomic `POST/DELETE` per-entry Q&A endpoints, canonical duplicate & unique-ID checks, numeric `score`/`salary` validation, concurrent `mutate()` & `os.replace`-failure tests, isolated API settings, stage descriptions EN/ES, and bilingual 4-part STAR schema.
- **PR #9 (`fix/audit-frontend-a11y-ux-polish`):** shared `DialogShell` (focus trap, focus restore, stacked `Escape`, low-viewport scroll), `useOpportunityMutations` hook, atomic Q&A + protected note drafts, shared `isSafeHttpUrl` + local civil date, `isPlaceholderData` pagination guard, offline system fonts (no Google Fonts) + custom SVG favicon, lazy `InterviewPrepView` with ID resolution & 4-part bilingual STAR, collapsible Stage Guide + inline stage hints, and cleaned public docs.

## Next Action
1. Merge stacked PRs #1 → #9 in order into `main` (or squash/rebase as preferred).
2. Plan and implement post-MVP roadmap: `FUT-01` AI suggestions panel, `FUT-02` optional Gmail sync adapter, `FUT-03` SQLite adapter behind `OfferRepository`, `FUT-04` open-source release polish.

## Sources of Truth
- `docs/REQUIREMENTS.md` · `docs/USER_MANUAL.md` · `AGENTS.md` · `DECISIONS.md` · `data/sample/`
