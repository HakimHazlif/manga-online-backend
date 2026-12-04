import { randomBytes } from 'crypto'
import { CacheStore } from './cacheStore'
import { hashParams } from './cacheKey'
import { BaseCacheService, CacheServiceOptions } from './base.cache.service'

export interface CacheRequest {
  /** The table of the service that reads (and owns the entries). */
  table: string
  /** Other tables whose changes must invalidate these entries. */
  dependsOn?: string[]
  kind: 'one' | 'list'
  /** Everything that makes the query unique: where, include, paging, ... */
  params: unknown
  ttl: number
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/

/** JSON turns Date into a string: turn ISO strings back into Date, so a hit equals a miss. */
const reviveDates = (_key: string, value: unknown) =>
  typeof value === 'string' && ISO_DATE.test(value) ? new Date(value) : value

const newToken = () =>
  `${Date.now().toString(36)}${randomBytes(4).toString('hex')}`

/**
 * Read-through cache with table versions.
 *
 * - Every entry key contains the current version of its table (and of the
 *   tables it depends on). A write replaces the version, so all old entries
 *   become unreachable at once and expire by TTL: no SCAN, no DEL.
 * - It FAILS OPEN: when the store is down or slow, the loader runs and the
 *   request is served from the database.
 * - Concurrent misses for the same key run the loader once (single-flight).
 */
export class CacheService extends BaseCacheService {
  constructor(
    storeFactory: (() => CacheStore) | null,
    options: CacheServiceOptions = {}
  ) {
    super(storeFactory, options)
  }

  async remember<T>(
    request: CacheRequest,
    loader: () => Promise<T>
  ): Promise<T> {
    if (!this.isEnabled) return loader()

    let key: string

    try {
      const store = this.getStore()
      key = await this.buildKey(store, request)

      const cached = await store.get(key)

      if (cached !== null) {
        this.counters.hits++
        return JSON.parse(cached, reviveDates) as T
      }
    } catch (error) {
      this.recordError('read', error)
      return loader()
    }

    this.counters.misses++

    const pending = this.inflight.get(key)
    if (pending) return pending as Promise<T>

    const promise = (async () => {
      const value = await loader()
      await this.write(key, value, request.ttl)
      return value
    })().finally(() => this.inflight.delete(key))

    this.inflight.set(key, promise)

    return promise
  }

  /** Marks everything cached for these tables as stale. Call it after a write. */
  async invalidate(...tables: string[]): Promise<void> {
    if (!this.isEnabled) return

    try {
      const store = this.getStore()
      await Promise.all(
        tables.map((t) => store.set(this.versionKey(t), newToken()))
      )
    } catch (error) {
      // Stale entries are then served until their TTL expires.
      this.recordError('invalidate', error)
    }
  }
  // ---------------------------------------------------------------- internals

  private versionKey(table: string): string {
    return `${this.prefix}:ver:${table}`
  }

  private async buildKey(
    store: CacheStore,
    request: CacheRequest
  ): Promise<string> {
    const tables = [request.table, ...(request.dependsOn ?? [])]
    const versionKeys = tables.map((t) => this.versionKey(t))
    const stored = await store.mget(versionKeys)

    const versions = await Promise.all(
      stored.map(async (version, i) => {
        if (version !== null) return version

        // Missing (first use, or evicted by Redis): create a NEW unique token,
        // never "0", so entries written under an older token cannot come back.
        await store.setIfAbsent(versionKeys[i], newToken())
        return (await store.get(versionKeys[i])) ?? newToken()
      })
    )

    return [
      this.prefix,
      request.table,
      request.kind,
      versions.join('.'),
      hashParams(request.params)
    ].join(':')
  }
}
