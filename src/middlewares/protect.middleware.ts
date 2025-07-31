import { RowDataPacket } from 'mysql2'
import pool from '../database'
import { UserType } from '../types/user.types'
import AppError from '../utils/appError'
import catchAsync from '../utils/catchAsync'
import { verifyToken } from '../utils/token'

export const authProtect = catchAsync(async (req, res, next) => {
  let token

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1]
  } else if (req.cookies?.jwt) {
    token = req.cookies.jwt
  }

  if (!token)
    return next(
      new AppError('تعذر العثور على المستخدم. يرجى تسجيل الدخول من جديد', 401)
    )

  const decoded = await verifyToken(token)

  const [userRow] = await pool.query<RowDataPacket[]>(
    `
      SELECT id, username, email, bio, avatar, role_id, theme, created_at, updated_at FROM users
      WHERE id = ? AND status = ?;
    `,
    [decoded.id, 'active']
  )

  if (
    !userRow ||
    (Array.isArray(userRow) && userRow.length === 0) ||
    !userRow[0]
  )
    return next(
      new AppError(
        'لم يتم العثور على حساب المستخدم المرتبط. قد تكون الجلسة منتهية الصلاحية.',
        401
      )
    )

  req.user = userRow[0] as UserType
  // res.locals.user = userRow[0] as UserType
  next()
})

export const restrictTo = (...permissionNames: string[]) =>
  catchAsync(async (req, res, next) => {
    const roleId = Number(req?.user?.role_id) ?? 4

    if (roleId === 1) return next()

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
