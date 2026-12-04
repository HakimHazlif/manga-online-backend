/**
 * Minimal key-value contract the cache needs from a store.
 * Implemented by adapters (Redis today); the core never imports a client.
 */
export interface CacheStore {
  get(key: string): Promise<string | null>

  /** Reads several keys at once; a missing key is `null`. */
  mget(keys: string[]): Promise<(string | null)[]>

  /** Writes a value. Without `ttlSeconds` (or with 0) the key never expires. */
  set(key: string, value: string, ttlSeconds?: number): Promise<'OK' | null>

  /** Writes a value only when the key does not exist yet. */
  setIfAbsent(
    key: string,
    value: string,
    ttlSeconds?: number
  ): Promise<'OK' | null>

  /** Deletes every key that starts with `prefix`; returns how many were deleted. */
  deleteByPrefix(prefix: string): Promise<number>

  close(): Promise<void>
}
