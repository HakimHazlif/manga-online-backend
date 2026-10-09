import { randomBytes } from 'crypto'
import { CacheStore } from './cacheStore'
import { hashParams } from './cacheKey'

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

export interface CacheServiceOptions {
  enabled?: boolean
  prefix?: string
  /** Entries larger than this are not cached. */
  maxEntryBytes?: number
  /** 0.1 = the TTL varies by +-10 %, so entries do not all expire together. */
  ttlJitter?: number
  logger?: Pick<Console, 'warn' | 'error'>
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
export class CacheService {
  private enabled: boolean
  private store: CacheStore | null = null
  private readonly inflight = new Map<string, Promise<unknown>>()
  private readonly counters = { hits: 0, misses: 0, errors: 0 }
  private lastErrorLog = 0

  private readonly prefix: string
  private readonly maxEntryBytes: number
  private readonly ttlJitter: number
  private readonly logger: Pick<Console, 'warn' | 'error'>

  /** `storeFactory` is called lazily, the first time the cache is really used. */
  constructor(
    private readonly storeFactory: (() => CacheStore) | null,
    options: CacheServiceOptions = {}
  ) {
    this.enabled = options.enabled ?? true
    this.prefix = options.prefix ?? 'cache'
    this.maxEntryBytes = options.maxEntryBytes ?? 1_000_000
    this.ttlJitter = options.ttlJitter ?? 0.1
    this.logger = options.logger ?? console
  }

  get isEnabled(): boolean {
    return this.enabled && this.storeFactory !== null
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled
  }

  stats() {
    return { ...this.counters }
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

  /** Deletes every key of this cache (only keys that start with the prefix). */
  async flush(): Promise<void> {
    if (this.storeFactory === null) return

    try {
      await this.getStore().deleteByPrefix(`${this.prefix}:`)
    } catch (error) {
      this.recordError('flush', error)
    }
  }

  async close(): Promise<void> {
    const store = this.store
    this.store = null

    if (store) await store.close().catch(() => undefined)
  }

  // ---------------------------------------------------------------- internals

  private getStore(): CacheStore {
    if (!this.store) {
      if (!this.storeFactory) throw new Error('No cache store configured')
      this.store = this.storeFactory()
    }

    return this.store
  }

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

  private async write(key: string, value: unknown, ttl: number): Promise<void> {
    if (value === undefined || value === null) return

    try {
      const raw = JSON.stringify(value)

      if (raw === undefined || Buffer.byteLength(raw) > this.maxEntryBytes)
        return

      await this.getStore().set(key, raw, this.withJitter(ttl))
    } catch (error) {
      this.recordError('write', error)
    }
  }

  private withJitter(ttl: number): number {
    const factor = 1 + (Math.random() * 2 - 1) * this.ttlJitter
    return Math.max(1, Math.round(ttl * factor))
  }

  private recordError(action: string, error: unknown): void {
    this.counters.errors++

    const now = Date.now()

    if (now - this.lastErrorLog < 10_000) return // one log line per 10 s

    this.lastErrorLog = now
    this.logger.warn(
      `[cache] ${action} failed, falling back to the database:`,
      error instanceof Error ? error.message : error
    )
  }
}
