import AppError from './error/AppError'

export type Limiter = {
  check: (key: string) => {
    limited: boolean
    remaining: number
    retryAfter: number
  }
}

export class RateLimiter {
  private readonly store: Map<string, number[]> = new Map()

  rateLimit({
    window: windowSec,
    max
  }: {
    window: number
    max: number
  }): Limiter {
    const windowMs = windowSec * 1000
    const store = this.store

    return {
      check(key: string) {
        const now = Date.now()
        const hits = (store.get(key) ?? []).filter((t) => now - t < windowMs)

        if (hits.length >= max) {
          const oldest = hits[0]
          const retryAfter = Math.ceil((oldest + windowMs - now) / 1000)
          return { limited: true, remaining: 0, retryAfter }
        }

        store.set(key, [...hits, now])

        // Cleanup old keys periodically (every 500 checks)
        if (Math.random() < 0.002) {
          for (const [k, v] of store.entries()) {
            if (v.every((t) => now - t >= windowMs)) store.delete(k)
          }
        }

        return { limited: false, remaining: max - hits.length, retryAfter: 0 }
      }
    }
  }

  static limitDependOnLastUpdate(updatedAt: Date): void {
    const RESEND_COOLDOWN_MS = 2 * 60 * 1000 // 2 minutes

    const timeSinceLastUpdate = Date.now() - new Date(updatedAt).getTime()
    if (timeSinceLastUpdate < RESEND_COOLDOWN_MS) {
      const secondsLeft = Math.ceil(
        (RESEND_COOLDOWN_MS - timeSinceLastUpdate) / 1000
      )
      throw new AppError(`انتظر ${secondsLeft} ثانية قبل المراجعة.`, 429)
    }
  }
}
