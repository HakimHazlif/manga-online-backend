import { RowDataPacket } from 'mysql2'
import pool from '../database'
import AppError from '../utils/appError.class'
import catchAsync from '../utils/catchAsync'

export const restrictTo = (...permissionNames: string[]) =>
  catchAsync(async (req, res, next) => {
    const roleId = Number(req?.user?.roleId) ?? 4

    // admin has all permissions
    if (roleId === 1) return next() // of course he can't create a comment or rely on behalf of someone else

    // guest have no permission
    if (roleId === 4 || permissionNames.length === 0)
      return next(new AppError('ليس لديك الصلاحية للقيام بهذا الإجراء', 403))

    const [permissionRows] = await pool.query<RowDataPacket[]>(
      `
        SELECT permissions.name FROM permissions
        JOIN permission_role ON permissions.id = permission_role.permission_id
        WHERE permission_role.role_id = ? AND permissions.name IN (?)
      `,
      [roleId, permissionNames]
    )

    if (
      !permissionRows ||
      (Array.isArray(permissionRows) && permissionRows.length === 0) ||
      !permissionRows[0]
    ) {
      return next(new AppError('ليس لديك الصلاحية للقيام بهذا الإجراء', 403))
    }

    next()
  })

export const restrictToUser = catchAsync(async (req, res, next) => {
  const roleId = Number(req?.user?.roleId) ?? 4

  if (roleId === 3 || roleId === 4)
    return next(new AppError('ليس لديك الصلاحية للقيام بهذا الإجراء', 403))

  next()
})

export const validePasswordFields = catchAsync(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body

  if (!currentPassword || !newPassword)
    return next(
      new AppError(
        'أحد الحقول المطلوبة مفقود: كلمة المرور الحالية أو كلمة المرور الجديدة',
        401
      )
    )

  if (currentPassword === newPassword)
    return next(new AppError('كلمتا المرور متطابقان. قدم كلمة مرور جديدة', 400))

  next()
})
