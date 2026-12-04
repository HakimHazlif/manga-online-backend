import { RedisCacheStore } from '../adapters/redis/redisCacheStore'
import { CacheService } from '../core/cache/cache.service'
import { ViewCounter } from '../core/cache/viewCounter'

const url = process.env.CACHE_REDIS_URL

const cacheStore = url ? () => new RedisCacheStore(url) : null

/**
 * The application's cache. Nothing connects to Redis until the cache is
 * enabled and used for the first time, so CACHE_ENABLED=false costs nothing.
 */
export const cacheService = new CacheService(cacheStore, {
  enabled: process.env.CACHE_ENABLED === 'true'
})

export const viewCounter = new ViewCounter(cacheStore, {
  enabled: process.env.CACHE_ENABLED === 'true',
  prefix: 'cache:views'
})
