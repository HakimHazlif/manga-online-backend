import rateLimit from 'express-rate-limit'
import AppError from '../../utils/error/AppError'

export const downloadRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: Number(process.env.DOWNLOAD_RATE_LIMIT ?? 10),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(new AppError('طلبات تحميل كثيرة. حاول مجددا بعد قليل', 429))
})
