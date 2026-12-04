import { CacheService } from './cache.service'
import { hashParams } from './cacheKey'
import { CacheStore } from './cacheStore'

/** In-memory CacheStore that records the TTLs and can be made to fail. */
class MemoryStore implements CacheStore {
  data = new Map<string, string>()
  ttls = new Map<string, number | undefined>()
  failing = false

  private check() {
    if (this.failing) throw new Error('store down')
  }

  async get(key: string) {
    this.check()
    return this.data.get(key) ?? null
  }

  async mget(keys: string[]) {
    this.check()
    return keys.map((k) => this.data.get(k) ?? null)
  }

  async set(key: string, value: string, ttl?: number) {
    this.check()
    this.data.set(key, value)
    this.ttls.set(key, ttl)
  }

  async setIfAbsent(key: string, value: string) {
    this.check()
    if (!this.data.has(key)) this.data.set(key, value)
  }

  async deleteByPrefix(prefix: string) {
    this.check()
    let n = 0
    for (const key of [...this.data.keys()]) {
      if (key.startsWith(prefix)) {
        this.data.delete(key)
        n++
      }
    }
    return n
  }

  async close() {}
}

const silent = { warn: () => undefined, error: () => undefined }

function setup(options = {}) {
  const store = new MemoryStore()
  const cache = new CacheService(() => store, { logger: silent, ...options })
  let calls = 0
  const loader =
    (value: unknown = { id: 1 }) =>
    async () => {
      calls++
      return value
    }

  return { store, cache, loader, calls: () => calls }
}

const request = (extra = {}) => ({
  table: 'manga',
  kind: 'one' as const,
  params: { where: { id: '1' } },
  ttl: 300,
  ...extra
})

describe('CacheService', () => {
  it('runs the loader on a miss and serves the next call from the cache', async () => {
    const { cache, loader, calls } = setup()

    const first = await cache.remember(request(), loader({ id: 1, name: 'A' }))
    const second = await cache.remember(request(), loader({ id: 99 }))

    expect(first).toEqual({ id: 1, name: 'A' })
    expect(second).toEqual({ id: 1, name: 'A' })
    expect(calls()).toBe(1)
    expect(cache.stats()).toEqual({ hits: 1, misses: 1, errors: 0 })
  })

  it('uses a different entry for different params', async () => {
    const { cache, loader, calls } = setup()

    await cache.remember(request({ params: { where: { id: '1' } } }), loader())
    await cache.remember(request({ params: { where: { id: '2' } } }), loader())

    expect(calls()).toBe(2)
  })

  it('builds the same key whatever the order of the properties', async () => {
    expect(hashParams({ a: 1, b: { c: 2, d: 3 } })).toBe(
      hashParams({ b: { d: 3, c: 2 }, a: 1 })
    )
    expect(hashParams({ a: 1, b: undefined })).toBe(hashParams({ a: 1 }))
  })

  it('invalidate makes the next read run the loader again', async () => {
    const { cache, loader, calls } = setup()

    await cache.remember(request(), loader())
    await cache.invalidate('manga')
    await cache.remember(request(), loader())

    expect(calls()).toBe(2)
  })

  it('invalidating another table does not affect the entry', async () => {
    const { cache, loader, calls } = setup()

    await cache.remember(request(), loader())
    await cache.invalidate('chapter')
    await cache.remember(request(), loader())

    expect(calls()).toBe(1)
  })

  it('invalidates the entries of a table that depends on the written table', async () => {
    const { cache, loader, calls } = setup()
    const withAuthor = request({ dependsOn: ['author'] })

    await cache.remember(withAuthor, loader())
    await cache.invalidate('author')
    await cache.remember(withAuthor, loader())

    expect(calls()).toBe(2)
  })

  it('runs the loader once for concurrent misses of the same key', async () => {
    const { cache, calls } = setup()
    let release: () => void = () => undefined
    const gate = new Promise<void>((resolve) => (release = resolve))
    let loads = 0

    const slow = async () => {
      loads++
      await gate
      return { id: 1 }
    }

    const all = Promise.all([
      cache.remember(request(), slow),
      cache.remember(request(), slow),
      cache.remember(request(), slow)
    ])

    await new Promise((r) => setTimeout(r, 20))
    release()
    const results = await all

    expect(loads).toBe(1)
    expect(results[0]).toEqual({ id: 1 })
    expect(results[2]).toEqual({ id: 1 })
    expect(calls()).toBe(0)
  })

  it('fails open: when the store is down the loader result is returned', async () => {
    const { cache, store, loader, calls } = setup()
    store.failing = true

    const result = await cache.remember(request(), loader({ id: 7 }))

    expect(result).toEqual({ id: 7 })
    expect(calls()).toBe(1)
    expect(cache.stats().errors).toBeGreaterThanOrEqual(1)
  })

  it('does not throw when invalidate or flush hit a failing store', async () => {
    const { cache, store } = setup()
    store.failing = true

    await cache.invalidate('manga')
    await cache.flush()

    expect(cache.stats().errors).toBeGreaterThanOrEqual(2)
  })

  it('gives back real Date objects on a hit', async () => {
    const { cache, loader } = setup()
    const created = new Date('2025-01-02T03:04:05.000Z')

    await cache.remember(request(), loader({ id: 1, createdAt: created }))
    const hit = await cache.remember<{ createdAt: Date }>(
      request(),
      async () => ({
        createdAt: new Date()
      })
    )

    expect(hit.createdAt instanceof Date).toBe(true)
    expect(hit.createdAt.getTime()).toBe(created.getTime())
  })

  it('does not cache null or undefined results', async () => {
    const { cache, loader, calls } = setup()

    await cache.remember(request(), loader(null))
    await cache.remember(request(), loader(null))

    expect(calls()).toBe(2)
  })

  it('does not cache entries bigger than the limit', async () => {
    const { cache, loader, calls } = setup({ maxEntryBytes: 20 })

    await cache.remember(request(), loader({ text: 'x'.repeat(100) }))
    await cache.remember(request(), loader({ text: 'x'.repeat(100) }))

    expect(calls()).toBe(2)
  })

  it('spreads the TTL by the jitter', async () => {
    const { cache, store, loader } = setup({ ttlJitter: 0.1 })

    for (let i = 0; i < 30; i++) {
      await cache.remember(request({ params: { i } }), loader())
    }

    const ttls = [...store.ttls.entries()]
      .filter(([key]) => !key.includes(':ver:'))
      .map(([, ttl]) => ttl as number)

    expect(ttls.length).toBe(30)
    for (const ttl of ttls) {
      expect(ttl).toBeGreaterThanOrEqual(270)
      expect(ttl).toBeLessThanOrEqual(330)
    }
  })

  it('never reuses an old entry after the version key was evicted', async () => {
    const { cache, store, loader, calls } = setup()

    await cache.remember(request(), loader({ v: 'old' }))
    store.data.delete('cache:ver:manga') // Redis evicted the version key

    const result = await cache.remember(request(), loader({ v: 'new' }))

    expect(result).toEqual({ v: 'new' })
    expect(calls()).toBe(2)
  })

  it('passes straight through when disabled', async () => {
    const { cache, store, loader, calls } = setup({ enabled: false })

    await cache.remember(request(), loader())
    await cache.remember(request(), loader())

    expect(calls()).toBe(2)
    expect(store.data.size).toBe(0)
  })

  it('can be enabled again at runtime', async () => {
    const { cache, loader, calls } = setup({ enabled: false })

    cache.setEnabled(true)
    await cache.remember(request(), loader())
    await cache.remember(request(), loader())

    expect(calls()).toBe(1)
  })

  it('flush deletes only the keys of the cache prefix', async () => {
    const { cache, store, loader } = setup()

    await cache.remember(request(), loader())
    store.data.set('bull:mail:1', 'job')

    await cache.flush()

    expect([...store.data.keys()]).toEqual(['bull:mail:1'])
  })

  it('does not create the store until the cache is used', async () => {
    let created = 0
    const cache = new CacheService(
      () => {
        created++
        return new MemoryStore()
      },
      { enabled: false, logger: silent }
    )

    await cache.remember(request(), async () => ({ id: 1 }))

    expect(created).toBe(0)
  })
})
