# STATUS — career-command-center

Updated: 2026-12-03 · Branch: `main`

## Now
- Clean, open-source-ready repository initialized in **English**, configured locally via `.env` (gitignored) to read private data from `CAREER_DATA_DIR`.
- Full specification documented in `docs/REQUIREMENTS.md` (including 15 stages with icons/colors, searchable `application_qa`, active interview/technical practice, and **FR-12** instant EN/ES UI switcher), awaiting final validation before writing the first red test.

## Done
- Copied and audited 22 curated skills from `ai-config/skills/` into `.agents/skills/` (zero PII, `__pycache__` removed).
- Enforced strict code vs. private-data separation (`.gitignore`, `.env.example`, local `.env`, anonymized English demo dataset in `data/sample/applications/tracker.yaml`).
- Documented English-only repo conventions, bilingual EN/ES UI requirement, stack, TDD rules, and future roadmap (AI suggestions panel + email sync) in `AGENTS.md`, `README.md`, `DECISIONS.md`, and `docs/REQUIREMENTS.md`.

## Next Action (next session)
1. Confirm any final tweaks to `docs/REQUIREMENTS.md` with the user.
2. Scaffold `backend/` (Python + FastAPI + Pydantic v2 + pytest, lightweight hexagonal) and `frontend/` (Vite + React + TS + Tailwind + TanStack Query + Zod + Vitest + EN/ES i18n) with an **end-to-end TDD tracer slice** (stage catalog + opportunities list from `CAREER_DATA_DIR` + EN/ES toggle).
3. Build MVP iteratively in TDD: filters/search/sorting → manual stage transitions with comments + `30d+ ghosted` detection → quick-entry form → detail sheet + global searchable `application_qa` bank → active interviews/technical practice + STAR bank (EN/ES) + stage playbooks → `./scripts/dev.sh`.

## User Pending (non-blocking)
- Final validation of `docs/REQUIREMENTS.md` at the start of the next session.

## Sources of Truth
- `docs/REQUIREMENTS.md` · `AGENTS.md` · `DECISIONS.md` · `data/sample/applications/tracker.yaml`
- Real personal data loaded strictly via `CAREER_DATA_DIR` in `.env` (outside git).
