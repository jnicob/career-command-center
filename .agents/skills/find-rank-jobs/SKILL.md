---
name: find-rank-jobs
description: Use when searching for job postings, verifying listing availability, deduplicating or scoring opportunities, comparing offers, analyzing skills gaps, checking pipeline status, or planning weekly job-search actions
---

# Find, Rank, and Track Opportunities

## Inputs

Read the candidate's profile, preferences (`job-preferences/preferences.yaml`), evidence bank (`master-cv/evidence-bank.yaml`), and tracker (`applications/tracker.yaml`) under `CAREER_DATA_DIR`.

Before browsing on an initial search, summarize what is already known and ask in a single message for any missing constraints: target roles, countries/timezones, work mode, minimum salary, languages, work authorization, desired technologies, and exclusions. Persist updated preferences only after explicit approval, and reuse them until changed.

## Workflow

1. **Confirm preferences once:** do not search or score until confirmed; allow `${VARIABLE}` only when the user intentionally leaves a field unrestricted or unknown.
2. **Source postings (when browsing is available):** prioritize the company's official careers page; supplement with regional/global job boards (LinkedIn, Wellfound, Welcome to the Jungle, Indeed, InfoJobs, Tecnoempleo, etc.).
3. **Verify live status:** confirm during the current session whether each posting is still open. If availability cannot be verified, mark it `unverified`, never `open`.
4. **Capture structured metadata:** canonical URL, company, role, location, work mode, posted date, stated salary (if any), and verification timestamp.
5. **Deduplicate cleanly:** normalize `company + role + location/date` into `dedupe_key`; merge all discovered URLs into `source_urls` on a single tracker record.
6. **Score against real evidence (0–100):** extract requirements and apply the weighted formula and thresholds in [ranking.md](references/ranking.md).
7. **Classify and propose tracker updates:** map to `apply_now`, `investigate`, or `discard`, and align with the 15-stage pipeline (`saved`, `preparing`, `applied`, `viewed`, `ghosted`, `on_hold`, `recruiter`, `technical`, `architecture`, `final`, `offer`, `accepted`, `rejected`, `withdrawn`, `closed`). Flag `applied`/`viewed` entries with >30 days of inactivity as candidates for `ghosted`. Write to `tracker.yaml` only after showing proposed changes and receiving approval.
8. **Focused modes:**
   - *Skills gap:* map role requirements against evidenced claims; never turn missing information into claimed experience.
   - *Compare:* side-by-side comparison of verified records (score breakdown, conditions, risks, strategic fit).
   - *Weekly plan:* concrete, bounded actions prioritized from active reminders (`next_action_due`) and high-fit leads.
   - *Status:* factual funnel summary from `tracker.yaml` (active, waiting, on hold, due reminders, stale 30d+, closed).

## Output Shape

Return a table grouped by classification:
`opportunity | match | evidence | gaps | risks | link | next_action`

Include verification date, source list, score breakdown, and proposed diffs to `tracker.yaml`.

## Hard Boundaries

- **No browsing available:** state it explicitly and ask the user for URLs or job descriptions; never fabricate search results.
- **Respect platform limits:** never bypass logins, CAPTCHAs, `robots.txt`, or anti-bot gates.
- **Never infer missing facts:** do not guess salary, work mode, sponsorship rules, or listing validity.
- **Separate gap types:** explicitly distinguish `evidenced`, `unconfirmed_inference`, `real_gap`, and `missing_info`.
- **Approval before external action:** never submit applications, send messages, or mutate `tracker.yaml` without explicit approval.
- **Data hygiene:** never store full scraped HTML pages, credentials, or unnecessary PII in the tracker.
