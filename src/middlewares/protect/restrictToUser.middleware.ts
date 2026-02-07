import AppError from '../../utils/error/AppError'
import catchAsync from '../../utils/catchAsync'

export const restrictToUser = catchAsync(async (req, res, next) => {
  const roleId = Number(req?.user?.roleId) ?? 4

  if (roleId === 3 || roleId === 4)
    return next(new AppError('ليس لديك الصلاحية للقيام بهذا الإجراء', 403))

  next()
})
