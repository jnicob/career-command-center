---
name: nico-security
description: Use when code handles authentication, authorization, untrusted input, secrets, external responses, file access, webhooks, or security-sensitive errors
---

# Security

Treat every value crossing a trust boundary as untrusted until its provenance
and constraints are verified. Repository-local rules override this skill.

## Security contract

1. **Map trust boundaries:** identify callers, identities, networks, storage,
   files, webhooks, external services, and the data crossing each boundary. Do
   not assume a framework, proxy, gateway, or internal network provides a
   control unless configuration and deployment evidence prove it.
2. **Validate input and output:** enforce type, shape, bounds, allowed values,
   size, and encoding at entry. Validate external responses before using or
   returning them. Apply context-specific escaping or sanitization at the sink;
   validation and sanitization do not establish identity or permission.
3. **Separate authentication from authorization:** authentication proves who
   the actor is from a trusted, non-forgeable source. Authorization decides
   whether that actor may perform this action on this resource. Never derive
   authenticated identity from a request body, path, query, or client-set
   header.
4. **Authorize at the resource boundary:** check the authenticated actor
   against the actual resource on every access or mutation. Possessing or
   guessing an identifier is not permission.
5. **Verify delegated authentication:** relying on an upstream component is
   valid only when direct access is blocked, client identity headers are
   stripped and replaced, identity provenance is protected and verified, and
   failure is closed. Otherwise authenticate locally.
6. **Protect secrets:** keep credentials out of source, client artifacts,
   URLs, logs, errors, fixtures, and generated files. Use scoped secret
   storage, least privilege, rotation, and explicit redaction.
7. **Return and log safely:** expose stable, allowlisted error codes and fields,
   not upstream bodies, stack traces, tokens, or internal details. Log the
   minimum structured context needed to investigate; redact sensitive data and
   avoid full requests or external responses.
8. **Check dependencies:** minimize dependencies and privileges; inspect
   provenance, maintenance, lockfile changes, known vulnerabilities, and
   dangerous install or runtime behavior. Pin or constrain versions according
   to local policy and remove unused packages.
9. **Guard shared mutable state under concurrency:** a check-then-act sequence
   (read a balance, counter, or quota; decide; then write) is not atomic just
   because it reads sequentially in the code — two concurrent callers can both
   pass the check before either write lands, producing a negative balance, a
   double-spent credit, or an over-issued quota. Enforce the invariant where
   the data lives: a single conditional update, a row lock held for the whole
   read-modify-write, or an optimistic-concurrency version check that fails
   the second writer. A guard performed in application code between two
   separate reads and writes does not fix this class of bug.

## Completion check

State which trust boundaries, authentication source, authorization decision,
schemas, redactions, error mappings, logs, and dependency risks were verified.
Treat missing deployment or runtime evidence as an explicit unresolved risk,
not as proof that a control exists.
