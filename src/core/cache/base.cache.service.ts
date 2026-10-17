import { CacheStore } from './cacheStore'

export interface CacheServiceOptions {
  enabled?: boolean
  prefix?: string
  /** Entries larger than this are not cached. */
  maxEntryBytes?: number
  /** 0.1 = the TTL varies by +-10 %, so entries do not all expire together. */
  ttlJitter?: number
  logger?: Pick<Console, 'warn' | 'error'>
}

export abstract class BaseCacheService {
  protected enabled: boolean
  protected store: CacheStore | null = null
  protected readonly inflight = new Map<string, Promise<unknown>>()
  protected readonly counters = { hits: 0, misses: 0, errors: 0 }
  protected lastErrorLog = 0

  protected readonly prefix: string
  protected readonly maxEntryBytes: number
  protected readonly ttlJitter: number
  protected readonly logger: Pick<Console, 'warn' | 'error'>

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

  protected getStore(): CacheStore {
    if (!this.store) {
      if (!this.storeFactory) throw new Error('No cache store configured')
      this.store = this.storeFactory()
    }

    return this.store
  }

  protected async write(
    key: string,
    value: unknown,
    ttl: number
  ): Promise<void> {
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

  protected withJitter(ttl: number): number {
    const factor = 1 + (Math.random() * 2 - 1) * this.ttlJitter
    return Math.max(1, Math.round(ttl * factor))
  }

  protected recordError(action: string, error: unknown): void {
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
