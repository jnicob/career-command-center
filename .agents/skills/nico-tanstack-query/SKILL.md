---
name: nico-tanstack-query
description: Use when a repository uses TanStack Query or React Query and code handles query keys, caching, invalidation, mutations, pagination, prefetching, or server state
---

# TanStack Query

Start by confirming the installed dependency, version, configuration, wrappers,
and repository-local conventions. Inspect the package manifest and lockfile,
the `QueryClient` provider and defaults, query helpers, persistence or
broadcasting, SSR integration, and existing tests before prescribing APIs.
Support the installed version: for example, v5 uses `gcTime` and
`placeholderData: keepPreviousData`, while older versions may use `cacheTime`
and `keepPreviousData: true`. Do not globally assume the latest version.
Repository-local rules override this skill.

## Define ownership before APIs

- Keep remote, asynchronously synchronized data in the query cache. Read
  server state directly from queries instead of continuously copying it into
  component state, stores, or effects.
- Keep interaction state local: open panels, selected tabs, uncommitted form
  drafts, and input text that has not become a committed filter.
- If editing needs a draft, initialize it at an explicit boundary and define
  reset, preservation, conflict, and upstream-change behavior. Do not maintain
  two silently synchronized sources of truth.
- Use `enabled` only when a query has a real unavailable dependency, such as a
  missing identifier or permission result. Do not use `enabled: false` as a
  manual-fetch mode; for genuinely imperative work, use the version-supported
  `fetchQuery` or equivalent client API.

## Build complete hierarchical keys

Use a factory with array keys that proceed from broad domain prefixes to
specific resources. Include every value the query function uses to determine
its result, including tenant or user scope, identifiers, normalized filters,
sort, locale, pagination, and feature variants.

```typescript
type ProjectFilters = {
  teamId?: string;
  status?: ProjectStatus;
  search?: string;
  sort: ProjectSort;
  page: number;
};

const normalizeProjectFilters = (
  filters: ProjectFilters,
): ProjectFilters => ({
  teamId: filters.teamId || undefined,
  status: filters.status || undefined,
  search: filters.search?.trim() || undefined,
  sort: filters.sort,
  page: Math.max(1, filters.page),
});

const projectKeys = {
  all: ['projects'] as const,
  lists: () => [...projectKeys.all, 'list'] as const,
  list: (filters: ProjectFilters) =>
    [...projectKeys.lists(), normalizeProjectFilters(filters)] as const,
  details: () => [...projectKeys.all, 'detail'] as const,
  detail: (projectId: string) =>
    [...projectKeys.details(), projectId] as const,
};
```

- Normalize at one boundary so semantically equivalent inputs share a key.
  Preserve distinctions that the backend treats differently.
- Serializable filter objects are appropriate key segments when supported by
  the installed version; avoid functions, class instances, and mutable values.
- Do not omit dependencies to increase cache reuse. Different server results
  must not collide.
- Prefixes are contracts for scoped operations. Keep list and detail branches
  separate so invalidation does not spread accidentally.

## Share query definitions

Define the key and function once and reuse them for hooks, prefetching, direct
cache reads, and SSR when the installed version supports a helper such as
`queryOptions`. In versions without that helper, create a typed local options
factory or use the repository's established equivalent.

```typescript
const projectDetailOptions = (projectId: string) =>
  queryOptions({
    queryKey: projectKeys.detail(projectId),
    queryFn: ({ signal }) =>
      projectsApi.getById({ projectId, signal }),
    staleTime: 30_000,
  });
```

Query functions must:

- consume the provided cancellation signal when the transport supports it;
- throw for unsuccessful responses instead of caching error payloads as data;
- validate untrusted runtime responses before they enter the cache;
- use exactly the dependencies represented by the key;
- avoid hidden reads from mutable global state.

Choose `select` for per-observer projections when suitable. Do not replace the
canonical cached model with a view-specific shape unless all consumers share
that contract.

## Set cache policy deliberately

- Set `staleTime` from freshness requirements and expected navigation, not a
  copied constant.
- Set `gcTime`, or the installed version's equivalent, from inactive-cache
  reuse, memory cost, persistence, and payload size.
- Decide refetch-on-mount, focus, reconnect, and polling from product
  correctness and runtime topology.
- Retry only operations likely to recover. Account for status codes,
  idempotency, offline behavior, backoff, test speed, and user-visible latency.
  Mutations commonly need a stricter retry policy than reads.
- Review global `QueryClient` defaults before adding local overrides.

## Paginate without cache collisions

For numbered or offset pagination:

- include page, sort, and every committed filter in the key;
- keep page and committed filters in the URL when navigation, sharing, or
  browser history require it;
- reset page to the first page when a result-shaping filter or sort changes;
- debounce or explicitly submit search input before it becomes a query filter;
- use the installed version's previous-data API: v5 commonly uses
  `placeholderData: keepPreviousData`, while older versions may use
  `keepPreviousData: true`;
- distinguish placeholder data from fresh data before enabling navigation;
- prefetch a next page only when the response says it exists.

Keep infinite queries on a distinct key branch and use the installed version's
`useInfiniteQuery` contract. Do not manually concatenate numbered pages into a
normal-query cache or reuse one cache entry for finite and infinite shapes.

## Scope invalidation and cache writes

Invalidate the narrowest prefix that represents data made uncertain by a
mutation:

```typescript
await queryClient.invalidateQueries({
  queryKey: projectKeys.lists(),
});
```

Confirm installed-version filter options and refetch semantics before choosing
active, inactive, exact, or predicate behavior. Never invalidate the entire
cache as a default.

When an update returns the complete canonical entity:

1. Write that entity to its detail key.
2. Invalidate the list prefix whose membership, ordering, aggregates, or pages
   may have changed.
3. Invalidate other related domains only when the mutation contract proves
   they are stale.

If the response is only a patch or omits server-derived fields, invalidate the
detail instead of claiming the partial value is canonical.

## Choose mutation consistency over spectacle

Prefer a non-optimistic flow when a mutation can change filtered membership,
ordering, permissions, totals, aggregates, or multiple pages. Keep current
data visible, expose pending and error states, prevent conflicting submissions
where needed, then apply the canonical response and scoped invalidation.

Use an optimistic update only when the change is reversible and every affected
cache can remain coherent. The full flow must:

1. cancel relevant in-flight queries;
2. snapshot every cache entry that will change;
3. apply an immutable optimistic update;
4. return rollback context;
5. restore all snapshots on failure;
6. reconcile or invalidate on settled according to the installed API.

Account for overlapping mutations and refetch races. If rollback cannot restore
membership, order, pages, totals, and detail consistently, do not optimize.

## Prefetch and SSR conditionally

- Reuse the shared query definition for hover, intent, route, or next-page
  prefetching. Respect freshness and avoid speculative work with low value,
  sensitive authorization, or expensive endpoints.
- If the repository renders queries on the server, use its installed
  prefetch/dehydrate/hydrate integration and framework conventions. Create
  request-scoped clients where required; never share user-specific cache data
  across requests.
- Preserve identical keys and compatible serialized data between server and
  client. Test hydration and stale/refetch behavior rather than adding SSR
  machinery to a client-only repository.

## Verification

Create a fresh isolated `QueryClient` per test, disable retries unless retry
behavior is under test, and clean up observers and timers.

Cover:

- key normalization, stability, hierarchy, and separation for every dependency;
- request parameter serialization, cancellation, errors, and runtime validation;
- cache separation for distinct filters, users, tenants, details, and pages;
- stale, garbage-collection, refetch, and retry decisions where behavior matters;
- dependent queries remaining idle without the dependency and starting when it appears;
- page transitions, filter reset, previous-data behavior, and next-page prefetch;
- finite and infinite query separation;
- successful canonical detail writes plus list-prefix invalidation;
- partial responses invalidating detail rather than corrupting it;
- mutation failure, unrelated-cache isolation, and inactive-query behavior;
- optimistic cancel, snapshot, race, rollback, and settled reconciliation when used;
- SSR dehydration and hydration only when the repository uses them.
