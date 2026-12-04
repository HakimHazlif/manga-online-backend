import { CacheStore } from './cacheStore'
import { BaseCacheService, CacheServiceOptions } from './base.cache.service'

export class ViewCounter extends BaseCacheService {
  constructor(
    storeFactory: (() => CacheStore) | null,
    options: CacheServiceOptions = {},
    private readonly ttlSeconds: number = 3600
  ) {
    super(storeFactory, options)
  }

  async shouldCount(resource: string, viewer: string): Promise<boolean> {
    if (!this.isEnabled) return true

    try {
      // If it is absent or it was expired then the view count should be icreased,
      // OK means it was set whether for first time or again, therefor should be counted
      // null means it is not absent, so it should not be counted again
      return (await this.getStore().setIfAbsent(
        `${this.prefix}:${resource}:${viewer}`,
        '1',
        this.ttlSeconds
      )) === 'OK'
        ? true
        : false
    } catch {
      return true
    }
  }
}
