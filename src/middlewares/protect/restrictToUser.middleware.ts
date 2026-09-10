import AppError from '../../utils/error/AppError'
import catchAsync from '../../utils/catchAsync'

export const restrictToUser = catchAsync(async (req, res, next) => {
  if (!req.user) return next(new AppError('لم يتم العثور على أي حساب', 404))

  const roleName = req.user.role.name

  // Task: add Role enum that contain unchanged roles like 'ADMIN', 'USER', and 'GUEST',
  // Task: add other methods to not allow to remove or update these roles
  if (roleName === 'USER' || roleName === 'GUEST')
    return next(new AppError('ليس لديك الصلاحية للقيام بهذا الإجراء', 403))

  next()
})
