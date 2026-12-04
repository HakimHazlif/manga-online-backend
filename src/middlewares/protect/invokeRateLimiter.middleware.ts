import { configController } from '../../config/instances'
import catchAsync from '../../utils/catchAsync'
import AppError from '../../utils/error/AppError'
import { Limiter } from '../../utils/rateLimiter'

export const invokeRateLimiter = (limiter: Limiter) =>
  catchAsync(async (req, res, next) => {
    if (configController.nodeEnv === 'e2e') return next()

    const ip: string | undefined = req.ip
    if (!ip)
      return next(new AppError('لا يمكن معالجة الطلب: تعذر تحديد المصدر', 429))

    const { limited, retryAfter } = limiter.check(ip)
    // if (limited) throw { validationError: rateLimitResponse(retryAfter) }
    if (!limited) {
      return next()
    }

    res
      .status(429)
      .json({
        message: `الكثير من التخمينات. إعادة كتابة في ${retryAfter} ثانية.`
      })
      .header({
        'Content-Type': 'application/json',
        'Retry-After': String(retryAfter),
        'X-RateLimit-Limit': 'exceeded'
      })
  })
