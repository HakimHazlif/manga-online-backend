---
name: cache
description: Use the backend's opt-in Redis cache safely, including version invalidation and fail-open behavior.
---

# Caching

- Consult `docs/cache.md` for exact APIs and implementation details.
- Caching is opt-in twice: a service declares `cachePolicy`, and a public route opts in with `applyCache`.
- Cache public, read-heavy data only when bounded staleness is acceptable. Do not cache user-dependent data or reads that must be exact.
- Never add `applyCache` to authenticated routes whose response varies by user.
- Use `read*` methods for cache-aware reads and `find*` methods when fresh database data is required. Custom handlers must choose explicitly.
- Declare all related tables that affect a cached result in `cachePolicy({ dependsOn: [...] })`.
- BaseService writes invalidate their own table. Custom repository writes must call `invalidateCache()` after success; transaction writes invalidate only after commit.
- Writes bypassing services (migrations, direct SQL, manual DB changes) do not invalidate cache; follow the documented flush procedure.
- Redis failures must fail open to the database, never fail the request.
- Use the dedicated cache Redis, never the BullMQ mail-queue Redis.
- New cache-backed components should extend `BaseCacheService`, use `getStore()`, guard disabled operation, report failures with `recordError`, and return the non-cache fallback on errors.
- Give each instance a distinct prefix and close every instance in the test lifecycle.
- Do not casually change TTLs, key/version semantics, cache eligibility, or invalidation behavior.
