---
name: nico-observability
description: Use when adding or reviewing logging, metrics, tracing, request correlation, health checks, alerts, or dashboards, or when debugging production behavior through telemetry
---

# Observability

Start by confirming what the platform already provides: log format and sink,
metrics system and scrape path, tracing setup, the canonical correlation
header, and where alerts and dashboards live. Extend the existing conventions
instead of inventing parallel ones. Repository-local rules override this
skill.

## Correlation is not optional

Every log line answers "which request was this?". Under time pressure the
first thing dropped is the request ID — and it is the one field that turns a
log pile into a story.

- Read the platform's correlation header (commonly `X-Request-Id`) at the
  boundary; generate one only when absent; echo it in responses and propagate
  it to downstream calls, queues, and webhooks.
- Attach it to all logs in the request scope via context (contextvars, ALS,
  MDC), not by threading a parameter through every call site.
- A domain ID (`task_id`) complements the request ID; it does not replace it
  — failures before the domain object exists still need correlation.

```python
ctx_request_id: ContextVar[str] = ContextVar("request_id", default="no_request_id")

class RequestContextFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        record.request_id = ctx_request_id.get()
        return True
```

## Logs: structured, bounded, safe

- One structured (JSON) event per line to stdout, using the platform's field
  names for severity, time, and message.
- Never dump full request/response payloads by default. Log an allowlist of
  fields and truncate free-form or binary-prone ones by name (prompts,
  base64, images, raw headers) with explicit length buckets. "Retention is
  short" does not cap the write rate that fills the disk today.
- Secrets and credentials never reach logs; redact by key before serializing
  (see nico-security). Text a user typed is content, not metadata — truncate
  and think before logging it.
- Log errors once, at the boundary that handles them, with the exception and
  context; do not log-and-rethrow at every layer.

## Metrics: bounded labels, named by contract

- Names follow `<service>_<noun>_<unit>`: `_total` for counters,
  `_seconds` for histogram durations; histogram buckets match the domain
  (an inference call is not a 100ms web request).
- Labels hold only bounded enums: endpoint, method, status, outcome, model,
  error type. User IDs, task IDs, UUIDs, emails, and free text never become
  labels — unbounded cardinality grows one time series per value until the
  metrics backend degrades. This boundary is not negotiable on request:
  per-entity drill-down belongs in logs, traces, or exemplars.
- Distinguish outcomes: a latency histogram labeled success/error and an
  error counter labeled by error type answer "what is slow and why"; a
  single unlabeled counter answers nothing.
- Telemetry never breaks the business flow: wrap metric emission and context
  enrichment so their failures are logged, not raised to the user.
- Disable or no-op tracing and profiling in tests.

## Health checks

- A cheap liveness endpoint that always answers when the process is up.
- Dependency checks (database ping, cache connect) belong in a separate
  readiness/deep check returning a structured 503 naming the failing
  dependency — never inside liveness, where a dependency blip restarts
  healthy pods.

## Alerts and dashboards

- Alert on user-facing symptoms (error rate, latency percentiles,
  saturation) with a sustained window, not on every internal fluctuation.
- Every alert carries a summary, a humanized description, a link to the
  dashboard that shows the signal, and a runbook link that says what to do.
  An alert nobody can act on is noise that trains people to ignore paging.
- Pair thresholds: same signal, warning and critical severities.
- Dashboards live as code in version control, matching the platform's
  conventions for naming, folders, and datasources.

## Verification

- A test or manual probe proves the request ID appears in logs for a failing
  request and is echoed in the response.
- Grep the diff for payload fields entering logs; each is allowlisted,
  truncated, or redacted deliberately.
- List each metric's label set and its worst-case cardinality before
  merging; reject any label whose value set is unbounded.
- Trigger the error path and confirm the error counter, the log event, and
  the 5xx metric all fire with correlated IDs.
