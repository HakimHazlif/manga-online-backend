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
      new AppError('أنت لست مسجلا الدخول! رجاء سجل دخولك لتتمكن من الوصول', 401)
    )

  const decoded = await verifyToken(token)

  const [userRow] = await pool.query<RowDataPacket[]>(
    `
      SELECT id, username, email, bio, avatar, role, theme, created_at, updated_at FROM users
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
      new AppError('لم يعد المستخدم المنتمي إلى هذا الرمز المميز موجودا!', 401)
    )

  req.user = userRow[0] as UserType
  // res.locals.user = userRow[0] as UserType
  next()
})
