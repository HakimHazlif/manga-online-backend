import rateLimit from 'express-rate-limit'
import AppError from '../../utils/error/AppError'

export const searchRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: Number(process.env.SEARCH_RATE_LIMIT ?? 30),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(new AppError('طلبات بحث كثيرة. حاول مجددا بعد قليل', 429))
})
