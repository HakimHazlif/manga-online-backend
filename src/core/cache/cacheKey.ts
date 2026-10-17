import { createHash } from 'crypto'
import HttpRequest from '../../common/interfaces/HttpRequest'

/**
 * JSON with sorted object keys and without `undefined` values, so two
 * equal queries always produce the same string whatever their key order.
 */
export function stableStringify(value: unknown): string {
  return JSON.stringify(value, (_key, v) => {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const sorted: Record<string, unknown> = {}

      for (const key of Object.keys(v).sort()) {
        const item = (v as Record<string, unknown>)[key]
        if (item !== undefined) sorted[key] = item
      }

      return sorted
    }

    return v
  })
}

/** Short, stable hash of the parameters of a query. */
export function hashParams(params: unknown): string {
  return createHash('sha1')
    .update(stableStringify(params) ?? 'undefined')
    .digest('hex')
    .slice(0, 24)
}

/** The signed-in user, otherwise a hash of IP + user agent. */
export const viewerKey = (req: HttpRequest): string =>
  req.user?.id ??
  createHash('sha256')
    .update(`${req.ip}|${req.get('user-agent') ?? ''}`)
    .digest('hex')
    .slice(0, 32)
