---
name: nico-zod
description: Use when validating unknown data, API payloads, forms, environment variables, schemas, transformations, or TypeScript runtime boundaries with Zod
---

# Zod

Use Zod at runtime boundaries to turn untrusted values into explicit,
application-safe models. Confirm that the repository uses Zod and follow its
local conventions first. Repository-local rules override this skill.

## Choose parsing behavior by trust boundary

- Accept network responses, request bodies, form data, environment variables,
  storage values, and decoded files as `unknown`.
- Use `safeParse` where invalid external data is an expected failure mode.
  Translate failure into the boundary's error vocabulary instead of allowing a
  `ZodError` to become an accidental generic failure.
- Use `parse` for controlled programmer invariants where invalid data indicates
  a defect and throwing is the intended contract, such as validating an object
  produced by a serializer immediately before sending it.
- Do not use TypeScript assertions to claim that unvalidated data matches a
  schema-derived type.

```typescript
const result = providerResponseSchema.safeParse(payload);

if (!result.success) {
  throw mapProviderValidationError(result.error.issues);
}

return result.data;
```

## Model presence truthfully

- Required means the key must exist with a valid value.
- `.optional()` means the key may be absent or `undefined`.
- `.nullable()` means the key is present but may contain `null`.
- `.nullish()` means the key may be absent, `undefined`, or `null`.
- Do not apply `.partial()` broadly for resilience. It hides contract failures
  and pushes `undefined` through the application. Make only fields whose
  absence is valid optional.
- Add defaults only when the domain defines a safe default. A default must not
  conceal missing required upstream data.

## Separate directional contracts

Keep these schemas distinct when their shapes or policies differ:

1. Inbound wire schema: validates the external representation.
2. Internal model schema or transform: exposes canonical application values.
3. Outbound command schema: validates caller intent.
4. Outbound wire schema: validates the serialized provider request.

Do not reuse a transformed response schema for outbound requests. Responses
often contain read-only fields, tolerate future additions, or use different
nullability and enum policies.

```typescript
const userResponseWireSchema = z.object({
  created_at: z.string().datetime({ offset: true }),
  display_name: z.string().min(1),
});

const userSchema = userResponseWireSchema.transform((wire) => ({
  createdAt: new Date(wire.created_at),
  displayName: wire.display_name,
}));

const updateUserRequestWireSchema = z
  .object({
    display_name: z.string().min(1),
  })
  .strict();

type UserWire = z.input<typeof userSchema>;
type User = z.output<typeof userSchema>;
```

Map `snake_case` to `camelCase` explicitly. Avoid generic key conversion when
fields have nested shapes, different semantics, or independently evolving
contracts. Derive types from schemas with `z.input`, `z.output`, or `z.infer`
instead of maintaining duplicate interfaces. Use `z.input` and `z.output` when
transforms make the two sides differ; `z.infer` is the output type.

## Conversion and unknown keys

- Prefer exact primitive schemas. Use coercion or preprocessing only for a
  documented wire format and only on the affected field.
- `z.coerce.boolean()` follows JavaScript truthiness, so strings such as
  `"false"` become `true`. Parse accepted boolean strings explicitly.
- Numeric strings need an explicit grammar, range, finiteness, integer, and
  safe-integer policy. Do not use binary floating-point for money when exact
  decimal arithmetic is required.
- Validate date strings, timezone expectations, and calendar validity before
  producing `Date`. Reject invalid dates rather than normalizing them silently.
- Choose object-key behavior intentionally: `.strict()` rejects unknown keys,
  `.passthrough()` retains them, and stripping removes them. Do not depend on a
  library-version default without stating the contract.
- If inbound compatibility requires `.passthrough()`, immediately transform to
  a canonical object containing only approved fields. Do not leak retained
  provider fields into domain models, logs, caches, or outbound payloads.

## Refinements, transforms, and evolving enums

- Keep transforms deterministic and free of I/O. Validate before transforming.
- Use `.refine()` for one-field predicates and `.superRefine()` for
  cross-field invariants. Attach issues to the most actionable `path`.
- Preserve useful issue paths through nested schemas and custom validation so
  forms, clients, and operators can identify the failing field.
- Set an explicit forward-compatibility policy for enum-like provider values:
  reject unknown values, preserve them as a discriminated `unknown` variant,
  or map them to a documented fallback. Never widen a known enum to `string`
  accidentally.
- A response may preserve a future enum value for observation while the
  outbound request schema still rejects it.

## Errors and safe observability

Map validation failures according to who owns the invalid value:

- Invalid user input: a stable client-facing validation response with safe
  field errors.
- Invalid upstream response: a dependency failure such as `502`; timeouts map
  separately, commonly to `504`.
- Invalid controlled internal value: a programmer error, surfaced according to
  local error handling.

Expose stable error codes and only the paths/messages appropriate to that trust
boundary. Logs may include issue codes, redacted paths, schema version, status,
and correlation identifiers. Do not log raw payloads, secrets, tokens, personal
data, or unreviewed issue values.

## Composition

Compose schemas when the reused fragment has the same semantics, ownership,
unknown-key policy, and evolution direction. Similar field names do not prove
that request, response, persistence, and form schemas share one contract.
Prefer small shared primitive schemas plus independent boundary objects over a
large base schema followed by many `pick`, `omit`, `partial`, and transform
operations that obscure what each boundary accepts.

## Verification

Test schemas as executable contracts:

- valid examples and every meaningful invalid category;
- required, optional, nullable, and nullish boundaries;
- minimum, maximum, empty, malformed, overflow, precision, and timezone cases;
- nested issue paths and custom refinement paths;
- `snake_case` to `camelCase` and all coercion or preprocessing behavior;
- unknown-key behavior for strict, passthrough, and stripping policies;
- known and future enum values according to the chosen policy;
- safe error mapping at user, upstream, and internal boundaries;
- outbound serialization independently from inbound parsing;
- type-level expectations for `z.input`, `z.output`, and public contracts.

Include regression tests that would detect schema/type drift, especially after
adding transforms, changing optionality, or evolving enum variants.
