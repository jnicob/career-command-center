# Security & Privacy Policy

## Local-First Privacy Model

Career Command Center is designed so that **zero personal job-search data** is ever stored inside this repository:

- **Decoupled Storage:** Personal applications and evidence banks live strictly outside git in the folder configured via `CAREER_DATA_DIR` in `.env` (gitignored).
- **Offline-Friendly UI:** The frontend uses local system fonts with zero external CDN/font requests and zero analytics or telemetry trackers.
- **Network Surface:** Backend CORS is restricted to loopback origins (`localhost` / `127.0.0.1`) with credentials disabled.
- **Boundary Validation:** All API inputs are validated with Pydantic v2 (rejecting blank required text and non-HTTP(S) URLs before touching disk) and all API responses are validated with Zod on the frontend.
- **Safe Persistence:** Writes to `tracker.yaml` run under an exclusive `fcntl.flock` lock using atomic `temp file + fsync + os.replace` swaps while preserving unknown per-opportunity fields.

## Reporting a Vulnerability

If you discover a security or privacy issue (such as an XSS vector, unsafe URL handling, path traversal, or data-corruption bug):

1. **Do not** disclose sensitive exploit details in a public issue if they put users at risk.
2. Open a GitHub Security Advisory on `jnicob/career-command-center` (or contact the maintainer via GitHub profile `@jnicob`).
3. Include reproduction steps, affected file paths, and expected vs. actual behavior.
