# STATUS — career-command-center

Updated: 2026-12-04 · Branch: `feat/interview-prep-and-practice` (stacked PRs #1 → #7)

## Now
- **Full MVP (`FR-01` through `FR-12`, `NFR-01` through `NFR-06`) implemented in TDD** across 7 clean stacked Pull Requests on public GitHub repo `jnicob/career-command-center`.
- All verification checks green (**44 backend pytest tests**, **15 frontend Vitest tests**, **`tsc --noEmit` 0 errors**, **`vite build` clean**, **`scripts/check_user_manual.sh` OK**, and live `./scripts/dev.sh` smoke test verified against `CAREER_DATA_DIR`).
- Ready for user manual testing, independent Codex cross-audit, and merging stacked PRs #1 → #7.

## Done
- **GitHub repo:** created public `jnicob/career-command-center` with zero PII in history and configured `origin`.
- **PR #1 (`feat/tracer-slice`):** hexagonal FastAPI backend + bilingual Vite/React/TS frontend + safe URL fallback (`official_url` → `source_urls[0]` → `company_url`) + `./scripts/dev.sh` & `Makefile`.
- **PR #2 (`docs/user-manual-and-readme`):** living English User Manual (`docs/USER_MANUAL.md`), automated doc-sync guard (`scripts/check_user_manual.sh` + GitHub Actions CI + PR template + `AGENTS.md` rule), and complete `README.md` run instructions.
- **PR #3 (`feat/stage-filters-and-search`):** per-stage counters (`count > 0` default + "Show all 15" toggle), 1-click stage & KPI group filtering, instant search, focus/source/date/reminders/stale filters (`FR-02`).
- **PR #4 (`feat/sorting-controls`):** multi-column sorting (`company`, `stage`, `last_activity_at`, `applied_at`, `next_action_due`, `score`, asc/desc with nulls sinking to bottom) via `aria-sort` column headers and mobile sort selector (`FR-02`).
- **PR #5 (`feat/stage-transitions-and-reminders`):** locked atomic `OfferRepository.mutate()`, manual stage transitions with audited `history[]` comments, closed-stage learnings/reasons, explicit `30d+` → `ghosted` (single & bulk), and `RemindersPanel` (`FR-03`, `FR-04`, `FR-11`).
- **PR #6 (`feat/detail-sheet-quick-entry-qa`):** Quick-Entry modal with `dedupe_key` duplicate check, interview-ready `OpportunityDetailDrawer` (editable URLs/summary/notes, contacts, score, timeline, per-opportunity Q&A), and global searchable `QABankView` with 1-click copy (`FR-05`, `FR-06`, `FR-07`).
- **PR #7 (`feat/interview-prep-and-practice`):** `GET /api/evidence` reading `master-cv/evidence-bank.yaml` (+ anonymized sample), `InterviewPrepView` with active-process `run-interview-practice` prompt generator, technical drills + timer, bilingual STAR bank, and stage playbooks (`FR-08`, `FR-09`, `FR-10`).

## Next Action
1. Run independent Codex cross-audit and address any findings.
2. Merge stacked PRs #1 → #7 in order on GitHub.
3. Plan post-MVP roadmap (`FUT-01` AI suggestions panel, `FUT-02` Gmail sync, `FUT-03` SQLite adapter, `FUT-04` open-source release polish).

## Sources of Truth
- `docs/REQUIREMENTS.md` · `docs/USER_MANUAL.md` · `AGENTS.md` · `DECISIONS.md` · `data/sample/`
