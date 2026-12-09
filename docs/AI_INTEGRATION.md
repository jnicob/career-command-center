# AI Assistant & Email Sync Integration Guide

Career Command Center is designed around a **local REST API** (`http://127.0.0.1:8000/api/*`) backed by atomic, locked YAML persistence (`CAREER_DATA_DIR/applications/tracker.yaml`). This lets you combine the speed of a visual dashboard with any external AI assistant — without paying for redundant API calls or risking corrupted YAML writes.

---

## 1. Recommended Workflow Today: External AI Assistant via Local API

Instead of embedding LLM credentials directly into the web app right away, you can operate your running local dashboard from **Antigravity**, **Codex CLI**, **Claude Code**, or any agent that supports skills or HTTP requests.

### Prerequisites
1. Start Career Command Center locally:
   ```bash
   ./scripts/dev.sh
   ```
2. Verify the API is reachable:
   ```bash
   curl -s http://127.0.0.1:8000/api/health
   # {"status":"ok","storage":"yaml"}
   ```
3. Load the versioned skill included in this repository:
   - [`.agents/skills/career-assistant-sync/SKILL.md`](../.agents/skills/career-assistant-sync/SKILL.md)

### One-Click Prompts from the Dashboard
Open the **Insights & AI** (**Insights e IA**) tab in the dashboard to copy pre-built bilingual (`EN` / `ES`) prompts for:
1. **Discover Job Leads from Email Alerts (LinkedIn, InfoJobs, Computrabajo, Indeed, Glassdoor, Tecnoempleo):** Pick a search scope (**Unread emails only** via `is:unread`, or a `3d`–`30d` lookback window) and toggle target job portals directly in the card. The assistant scans recent alert digests and recruiter emails, deduplicates against `GET /api/opportunities?limit=500`, and returns a numbered shortlist with **direct clickable links** to open each posting detail. From there, you either paste the full job description of chosen postings to evaluate and save them, or quick-save selected leads as `stage: "saved"`.
2. **Evaluate & Add Pasted Posting via API:** After clicking a posting link and copying its full detail, paste it so the assistant scores fit (`0–100` total + 5-dimension breakdown) against `GET /api/evidence`, checks duplicates, recommends `profile_focus` and `cv_variant`, and persists the scored opportunity via `POST /api/opportunities` (or enriches an existing `saved` lead via `PATCH /api/opportunities/{id}`).
3. **Sync Job Status Emails (Gmail → Local API):** Ideal in **Antigravity** (with the Gmail plugin connected) or any assistant with email read access. The assistant reads your current pipeline (`GET /api/opportunities?limit=500`), scans recent job emails for confirmations, rejections, or interview invites, presents a proposal table, and applies ONLY confirmed changes via `PATCH /api/opportunities/{id}/stage` with `"source": "assistant_sync"`.
4. **Draft Application Form Answers (`application_qa`):** The assistant queries `GET /api/qa` and `GET /api/evidence` to draft consistent, evidence-backed answers and saves approved entries atomically via `POST /api/opportunities/{id}/qa`.

### Safety Guarantees Built Into the API
- **Exclusive file lock + atomic swap:** concurrent UI edits and assistant requests cannot corrupt `tracker.yaml`.
- **Non-destructive YAML merge:** custom fields (such as `offer_summary`) on untouched or edited opportunities are preserved.
- **Strict validation:** blank company/role/Q&A text and non-HTTP(S) URLs return `422` without touching disk; duplicate entries return `409`.
- **Audit trail:** every stage transition records `source` (`"manual"` vs. `"assistant_sync"`) inside immutable `history[]`.

---

## 2. Roadmap TODO: Standalone Embedded AI Mode (`FUT-01`)

The long-term goal is to also allow Career Command Center to run **100% independently** with built-in AI features directly inside the backend — without requiring an external chat client.

When implementing `FUT-01`, follow this hexagonal blueprint:
- Define an `AiProvider` protocol in `backend/src/career_command_center/application/ports.py`.
- Select the adapter strictly via `.env` (`AI_PROVIDER=deterministic | openai_compatible | codex_cli`):
  1. **`deterministic` (default):** zero API keys, zero network calls (already powers `GET /api/insights`).
  2. **`openai_compatible` (`AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`):** one HTTP adapter supporting cost-effective cloud APIs (**DeepSeek**, **Kimi / Moonshot**, **OpenRouter**, **OpenAI**) as well as 100% private local inference (**Ollama** / **LM Studio** at `http://127.0.0.1:11434/v1`).
  3. **`codex_cli` (optional local adapter):** invokes `codex exec --sandbox read-only` with strict timeout for local developer setups with an authenticated Codex CLI session.
- **Privacy boundary:** redact emails, phone numbers, and free-text private notes before sending any payload to a cloud LLM provider.
- **Optional SQLite (`FUT-03`):** deferred until dataset volume or built-in email caching requires relational indexing / `FTS5` beyond YAML's personal-scale sweet spot.
