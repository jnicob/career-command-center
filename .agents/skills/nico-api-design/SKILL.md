---
name: nico-api-design
description: Use when designing, adding, or reviewing HTTP API endpoints, OpenAPI specs, request/response schemas, error contracts, pagination, versioning, or breaking-change decisions
---

# API design

Start by reading the API's existing spec and conventions — paths, casing,
auth, error shape, pagination style, versioning policy — and match them; a
public API's worst property is being inconsistent with itself. Repository-
local rules override this skill.

## Transport semantics are not yours to re-invent

- Status codes carry the outcome: 2xx success, 4xx caller error, 5xx server
  error. Gateways, SDKs, retries, monitoring, and billing key off them;
  "always 200 with `success: false`" breaks every one of those silently.
- No envelope field that duplicates the status code. Success responses
  return the resource or collection directly; a `success: true` boolean is
  dead weight that can contradict the code.
- Method matches meaning: reads are GET (cacheable, no body), identifiers go
  in the path, actions that create/change state use POST/PUT/PATCH/DELETE.
  Paths name resources, not verbs — `GET /users/{id}/reports`, not
  `POST /getUserReports`.

## Errors are a contract, not a message

Every failure returns one machine-readable shape, identical across the API:

```json
{
  "error": {
    "code": "user_not_found",
    "message": "User 123 does not exist",
    "details": [{ "field": "user_id", "issue": "unknown" }]
  }
}
```

- `code` is a stable, documented enum clients can branch on; the
  human-readable `message` can change wording, the code cannot.
- Adopt RFC 9457 (problem+json) when no house shape exists; never make
  clients parse prose.
- Document which codes each endpoint can return; validation errors name the
  offending field.

## Collections paginate from day one

"The list is small" is a statement about today. An unbounded public
collection grows until responses time out, and adding pagination later
changes observable behavior for every client. Ship `limit` (with a
documented default and maximum) plus a cursor or page token, and return the
next-cursor in the response. A capped, documented `limit` default is the
floor even when callers omit parameters.

## Compatibility is the default; breaking is a project

- Renaming or removing a field, changing a type, or tightening validation on
  a public endpoint is a breaking change regardless of size. "It's a small
  change" measures your diff, not the client's outage.
- Evolve additively: add the new field alongside the old, mark the old
  `deprecated` in the spec with a sunset date, announce in the changelog,
  and remove only after the deprecation window — with usage data confirming
  it is safe, when telemetry exists.
- A client-team decision does not authorize breaking external clients; that
  is a product/support decision recorded explicitly, not a silent commit.

## Schema honesty

- A field is `required` or has a server-side default — never both; the
  combination is a contradiction that generators and validators resolve
  differently.
- Enums, formats, min/max, and nullability in the spec must match what the
  server actually enforces; the spec is the contract, not decoration.
- State auth requirements and rate-limit behavior (429 + retry semantics) in
  the spec for every public endpoint.

## Verification

- Diff the new spec against the API's conventions: casing, path style,
  error shape, pagination params all match existing endpoints.
- Lint/validate the spec and regenerate any bundled artifacts; a spec that
  does not validate is not done.
- Exercise the error paths against the real handler: wrong input, missing
  resource, and unauthorized calls return the documented codes and shapes.
- For any deprecation, the changelog entry, the `deprecated` marker, and
  both fields carrying the same value are all present in the same change.
