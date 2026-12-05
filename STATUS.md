# STATUS — career-command-center

Updated: 2026-12-04 · Branch: `docs/open-source-release-polish` (PRs #10 → #11 open against `main`)

## Now
- **MVP (`FR-01`–`FR-12`, `NFR-01`–`NFR-06`) + full Codex audit hardening** merged and live on `origin/main` (`058e973`).
- **Two post-MVP PRs open & verified:**
  - **PR #10 (`feat/assistant-sync-and-insights`):** deterministic `GET /api/insights`, explicit `source` attribution (`manual` / `assistant_sync`), bilingual **Insights & AI** tab with 1-click assistant prompts, portable `.agents/skills/career-assistant-sync/SKILL.md`, and `docs/AI_INTEGRATION.md` (with `FUT-01` embedded autonomous AI logged as future TODO and `FUT-03` SQLite deferred).
  - **PR #11 (`docs/open-source-release-polish`):** `LICENSE` (MIT), `CONTRIBUTING.md`, `SECURITY.md`, CI/license badges, and Mermaid architecture diagram in `README.md`.

## Done
- Merged PRs `#1`–`#9` via fast-forward into `main` (51 backend + 18 frontend tests verified before push).
- Added PR #10 (`GET /api/insights`, `InsightsView`, `career-assistant-sync` skill, `docs/AI_INTEGRATION.md`) — 53 backend tests + 19 frontend tests green.
- Added PR #11 (`LICENSE`, `CONTRIBUTING.md`, `SECURITY.md`, polished `README.md`).

## Next Action
1. Review and merge PR #10 and PR #11 into `main` (locally fast-forward or via GitHub).
2. Test the `career-assistant-sync` workflow live with Antigravity (Gmail plugin) or Codex against `./scripts/dev.sh`.
3. Future TODO (`FUT-01`): add standalone embedded `AiProvider` (`openai_compatible` for DeepSeek/Kimi/Ollama + optional `codex_cli`) when full self-contained AI mode is prioritized.

## Sources of Truth
- `docs/REQUIREMENTS.md` · `docs/USER_MANUAL.md` · `docs/AI_INTEGRATION.md` · `AGENTS.md` · `DECISIONS.md` · `data/sample/`
