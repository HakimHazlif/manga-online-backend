/** Caching rules of one service. Caching is OFF unless a service opts in. */
export interface CachePolicy {
  enabled: boolean
  /** Seconds a list (`findAll`, `findManyBy`) stays cached. */
  listTtl: number
  /** Seconds a single entity (`findOneById`, `findOneBySlug`, `findOneBy`) stays cached. */
  oneTtl: number
  /**
   * Tables whose data appears in this service's reads (through `include`).
   * When one of them changes, this service's cached reads become stale.
   */
  dependsOn: string[]
}

export const CACHE_DISABLED: CachePolicy = {
  enabled: false,
  listTtl: 0,
  oneTtl: 0,
  dependsOn: []
}

/** Opts a service in: lists 60 s, single entities 5 min, unless overridden. */
export function cachePolicy(
  options: Partial<Omit<CachePolicy, 'enabled'>> = {}
): CachePolicy {
  return { enabled: true, listTtl: 60, oneTtl: 300, dependsOn: [], ...options }
}

/** For rarely changing reference data (status, comic types, categories): 1 hour. */
export const REFERENCE_DATA_POLICY: CachePolicy = cachePolicy({
  listTtl: 3600,
  oneTtl: 3600
})
