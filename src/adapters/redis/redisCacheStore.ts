import Redis from 'ioredis'
import { CacheStore } from '../../core/cache/cacheStore'

/**
 * Redis implementation of CacheStore.
 *
 * Unlike the BullMQ connection (which waits for Redis forever), this client
 * FAILS FAST: a short command timeout and no offline queue, so a Redis
 * outage costs a few milliseconds per request instead of hanging it.
 */
export class RedisCacheStore implements CacheStore {
  private readonly client: Redis

  constructor(url: string) {
    this.client = new Redis(url, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      commandTimeout: 250,
      connectTimeout: 1000,
      retryStrategy: (attempt) => Math.min(attempt * 200, 5000)
    })

    // Required: without a listener ioredis prints every connection error.
    // Failures are reported by CacheService when a command fails.
    this.client.on('error', () => undefined)
  }

  get(key: string): Promise<string | null> {
    return this.client.get(key)
  }

  mget(keys: string[]): Promise<(string | null)[]> {
    return keys.length ? this.client.mget(...keys) : Promise.resolve([])
  }

  async set(
    key: string,
    value: string,
    ttlSeconds?: number
  ): Promise<'OK' | null> {
    if (ttlSeconds && ttlSeconds > 0) {
      return await this.client.set(key, value, 'EX', ttlSeconds)
    } else {
      return await this.client.set(key, value)
    }
  }

  async setIfAbsent(
    key: string,
    value: string,
    ttlSeconds?: number
  ): Promise<'OK' | null> {
    if (ttlSeconds && ttlSeconds > 0) {
      return await this.client.set(key, value, 'EX', ttlSeconds, 'NX')
    } else {
      return await this.client.set(key, value, 'NX')
    }
  }

  async deleteByPrefix(prefix: string): Promise<number> {
    let deleted = 0
    const stream = this.client.scanStream({ match: `${prefix}*`, count: 200 })

    for await (const keys of stream as AsyncIterable<string[]>) {
      if (keys.length) deleted += await this.client.unlink(...keys)
    }

    return deleted
  }

  async close(): Promise<void> {
    await this.client.quit().catch(() => this.client.disconnect())
  }
}
