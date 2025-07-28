import bcrypt from 'bcrypt'
import jwt, { JwtPayload } from 'jsonwebtoken'
import crypto from 'crypto'
import { NextFunction, Response } from 'express'
import RequestHttp from '../types/request.types'
import AppError from '../utils/appError'
import catchAsync from '../utils/catchAsync'
import pool from '../database'
import { ResultSetHeader, RowDataPacket } from 'mysql2'
import { UserType } from '../types/user.types'
import 'dotenv/config'
import Email from '../utils/email'
import { signToken, verifyToken } from '../utils/token'

const createSendToken = (user: UserType, codeStatus: number, res: Response) => {
  const accessToken = signToken(user, false)
  const refreshToken = signToken(user, true)

  res.cookie('jwt', refreshToken, {
    httpOnly: true,
    maxAge: Number(process.env.JWT_REFRESH_EXPIRATION) * 24 * 60 * 60 * 1000
  })

  res.status(codeStatus).json({
    status: 'success',
    accessToken,
    refreshToken:
      process.env.NODE_ENV === 'production' ? undefined : refreshToken,
    data: {
      user
    }
  })
}

export const refreshAccessToken = catchAsync(async (req, res, next) => {
  const user = req.user as UserType // from authProtect middleware
  const accessToken = signToken(user, false)

  res.status(200).json({
    status: 'success',
    data: {
      user
    },
    accessToken
  })
})

export const signup = catchAsync(async (req, res, next) => {
  const { username, email, password, role } = req.body

  if (!password || !username || !email)
    return next(
      new AppError(
        'أحد الحقول المطلوبة مفقود: الاسم المستخدم، البريد الالكتروني، كلمة المرور',
        400
      )
    )

  const hashedPassword = await bcrypt.hash(password, 12)
  const safeRole = !role ? 3 : role // remember to sanitize body from role.. That's for only create admin account with access token for owner

  const [result] = await pool.query<ResultSetHeader>(
    `
      INSERT INTO users (username, email, password, role_id)
      VALUES (?, ?, ?, ?)
    `,
    [username, email, hashedPassword, safeRole]
  )

  if (!result.insertId)
    return next(new AppError('فشل إنشاء حساب جديد. رجاء حاول مرة أخرى', 500))

  const [userRows] = await pool.query<RowDataPacket[]>(
    `
      SELECT id, username, email FROM users
      WHERE id = ?;
    `,
    [result.insertId]
  )

  if (!userRows || (Array.isArray(userRows) && userRows.length === 0))
    return next(new AppError('فشل إنشاء حساب جديد. رجاء حاول مرة أخرى', 500))

  const newUser = userRows[0] as UserType
  // const token = signToken(newUser, false)
  // const url = `http://localhost:3000/confirm-email/${token}`

  // await new Email(newUser, url).sendConfirmSignup()

  // res.status(200).json({
  //   status: 'success',
  //   message: 'تحقق من بريدك الالكتروني لتأكيد حسابك'
  // })
  createSendToken(newUser, 200, res)
})

export const confirmSignupToken = catchAsync(async (req, res, next) => {
  const { token } = req.params

  const decode = jwt.verify(
    token,
    process.env.JWT_ACCESS_SECRET as string
  ) as JwtPayload

  const [userResult] = await pool.query<RowDataPacket[]>(
    `
        SELECT id, username, email, bio, avatar, role_id, theme, created_at, updated_at, last_login FROM users
        WHERE id = ?
      `,
    [decode.id]
  )

  if (
    !userResult ||
    (Array.isArray(userResult) && userResult.length === 0) ||
    !userResult[0]
  )
    return next(new AppError('لم يعثر على المستخدم', 404))

  const user = userResult[0] as UserType

  await pool.query(
    `
      UPDATE users
      SET is_verified = ?
      WHERE id = ?
      `,
    [1, user.id]
  )

  createSendToken(user, 200, res)
})

export const login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body

  if (!email || !password) {
    return next(
      new AppError(
        'أحد الحقول المطلوبة مفقود: البريد الالكتروني أو كلمة المرور',
        400
      )
    )
  }

  const [userRow] = await pool.query<RowDataPacket[]>(
    `
      SELECT id, username, email, password, bio, avatar, role_id, theme, created_at, updated_at, last_login FROM users
      WHERE email = ? AND status = ? AND is_verified = ?;
    `,
    [email, 'active', 1]
  )
  const user = userRow[0] as UserType

  if (!user) return next(new AppError('لم يعثر على المستخدم', 404))

  const correctPassword = user.password
    ? await bcrypt.compare(password, user.password)
    : false

  if (!correctPassword)
    return next(new AppError('بيانات اعتماد غير صالحة', 401))

  user.password = undefined

  createSendToken(user, 200, res)
})

export const restrictTo =
  (permissionName: string) =>
  async (req: RequestHttp, res: Response, next: NextFunction) => {
    const user = req.user as UserType

    const roleId = user?.role_id ?? 4

    const [permissionRows] = await pool.query<RowDataPacket[]>(
      `
        SELECT permissions.name FROM permissions
        JOIN permission_role ON permissions.id = permission_role.permission_id
        WHERE permission_role.role_id = ? AND permissions.name = ?
      `,
      [roleId, permissionName]
    )

    if (
      !permissionRows ||
      (Array.isArray(permissionRows) && permissionRows.length === 0) ||
      !permissionRows[0]
    ) {
      return next(new AppError('ليس لديك الإذن للقيام بهذا الإجراء', 403))
    }

    next()
  }

export const logout = (req: RequestHttp, res: Response) => {
  res.cookie('jwt', 'loggedout', {
    expires: new Date(Date.now() + 10 + 1000),
    httpOnly: true
  })
  res.status(200).json({ status: 'success' })
}

export const forgetPassword = catchAsync(async (req, res, next) => {
  const [userResult] = await pool.query<RowDataPacket[]>(
    `
      SELECT id, username, email FROM users
      WHERE email = ?
    `,
    [req.body.email]
  )

  if (
    !userResult ||
    (Array.isArray(userResult) && userResult.length === 0) ||
    !userResult[0]
  )
    return next(
      new AppError('لا يوجد مستخدم ينتمي لهذا البريد الالكتروني', 404)
    )

  const user = userResult[0] as UserType

  const resetToken = crypto.randomBytes(32).toString('hex')

  const hashedResetToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex')

  await pool.query(
    `
      UPDATE users
      SET password_reset_token = ?, password_reset_expires = ?
      WHERE id = ?
    `,
    [hashedResetToken, Date.now() + 10 * 60 * 1000, user.id]
  )

  try {
    const resetURL = `${req.protocol}://${req.get('host')}/api/v4/users/resetPassword/${resetToken}`

    await new Email(user, resetURL).sendPasswordReset()

    res.status(200).json({
      status: 'success',
      message: 'الرمز المميز أرسل إلى البريد الالكتروني'
    })
  } catch (error) {
    console.log(error)
    return next(
      new AppError(
        'هناك خطأ وقع خلال إرسال البريد الالكتروني. رجاء حاول مرة أخرى',
        500
      )
    )
  }
})

export const resetPassword = catchAsync(async (req, res, next) => {
  const { password } = req.body

  const hashedToken = crypto
    .createHash('sha256')
    .update(req.params.token)
    .digest('hex')

  const [userResult] = await pool.query<RowDataPacket[]>(
    `
      SELECT id, username, email FROM users
      WHERE password_reset_token = ? AND password_reset_expires > ?
    `,
    [hashedToken, Date.now()]
  )

  if (
    !userResult ||
    (Array.isArray(userResult) && userResult.length === 0) ||
    !userResult[0]
  )
    return next(new AppError('الرمز المميز غير صالح أو انتهت صلاحيته', 400))

  const user = userResult[0] as UserType
  const hashedPassword = await bcrypt.hash(password, 12)

  await pool.query(
    `
      UPDATE users
      SET password = ?, password_reset_token = ?, password_reset_expires = ?
      WHERE id = ?
    `,
    [hashedPassword, undefined, undefined, user.id]
  )

  createSendToken(user, 200, res)
})

export const updatePassword = catchAsync(async (req, res, next) => {
  const currentPassword = req.body?.currentPassword
  const newPassword = req.body?.newPassword

  if (!currentPassword || !newPassword)
    return next(
      new AppError(
        'أحد الحقول المطلوبة مفقود: كلمة المرور الحالية أو كلمة المرور الجديدة',
        401
      )
    )

  const [userResult] = await pool.query<RowDataPacket[]>(
    `
      SELECT id, username, email, password, bio, avatar, role_id, theme FROM users
      WHERE id = ?
    `,
    [req.user?.id]
  )

  const user = userResult[0] as UserType

  const correctPassword = user.password
    ? await bcrypt.compare(currentPassword, user.password)
    : false

  if (!correctPassword)
    return next(new AppError('كلمة مرورك الحالية خاطئة', 401))

  const hashedPassword = await bcrypt.hash(newPassword, 12)

  await pool.query(
    `
      UPDATE users
      SET password = ?
      WHERE id = ?
    `,
    [hashedPassword, req.user?.id]
  )

  user.password = undefined

  createSendToken(user, 200, res)
})
