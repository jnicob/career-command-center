# STATUS — career-command-center

Updated: 2026-12-05 · Branch: `feat/email-opportunity-discovery` (PR #12 ready against `main`)

## Now
- **PRs `#1`–`#11`** (MVP `FR-01`–`FR-12`, `NFR-01`–`NFR-06`, Codex audit hardening, Insights & AI tab, `career-assistant-sync` skill, MIT license & open-source docs) merged and live on `origin/main` (`8bd1350`).
- **PR #12 (`feat/email-opportunity-discovery`):** adds Email Opportunity Discovery (LinkedIn, InfoJobs, Computrabajo, Indeed, Glassdoor, Tecnoempleo) with configurable lookback & portal chips in `InsightsView`, full 2-step discovery → paste-detail → score workflow in `.agents/skills/career-assistant-sync/SKILL.md`, and validated `score` (`0-100` + 5 dimensions) persistence on `POST /api/opportunities` and `PATCH /api/opportunities/{id}`.

## Done
- Merged PRs `#10` and `#11` via fast-forward into `main` (`8bd1350`) and pruned merged branches.
- Added validated `score` support to `CreateOpportunityUseCase` & `UpdateOpportunityUseCase` + API schemas (54 backend pytest tests passing).
- Added interactive Email Lead Discovery card + updated Evaluate & Add prompt in `InsightsView.tsx` (5 suites / 19 frontend tests passing).
- Updated `.agents/skills/career-assistant-sync/SKILL.md`, `docs/AI_INTEGRATION.md`, and `docs/USER_MANUAL.md`.

## Next Action
1. Run manual QA walkthrough across all dashboard features + live email lead discovery test with Antigravity (Gmail plugin) against `./scripts/dev.sh`.
2. Merge PR #12 into `main` once validated.
3. Future TODO (`FUT-01`): standalone embedded `AiProvider` (`openai_compatible` for DeepSeek/Kimi/Ollama + optional `codex_cli`) when self-contained AI mode is prioritized.

## Sources of Truth
- `docs/REQUIREMENTS.md` · `docs/USER_MANUAL.md` · `docs/AI_INTEGRATION.md` · `AGENTS.md` · `DECISIONS.md` · `data/sample/`
