import { RedisCacheStore } from '../adapters/redis/redisCacheStore'
import { CacheService } from '../core/cache/cache.service'

const url = process.env.CACHE_REDIS_URL

/**
 * The application's cache. Nothing connects to Redis until the cache is
 * enabled and used for the first time, so CACHE_ENABLED=false costs nothing.
 */
export const cacheService = new CacheService(
  url ? () => new RedisCacheStore(url) : null,
  { enabled: process.env.CACHE_ENABLED === 'true' }
)
