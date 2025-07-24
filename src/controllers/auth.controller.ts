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

const signToken = (user: UserType, isRefresh: boolean) => {
  const secret = isRefresh
    ? (process.env.JWT_REFRESH_SECRET as string)
    : (process.env.JWT_ACCESS_SECRET as string)

  const expiresIn = isRefresh
    ? parseInt(process.env.JWT_REFRESH_EXPIRATION || '90', 10)
    : parseInt(process.env.JWT_ACCESS_EXPIRATION || '15', 10)

  const unit = isRefresh ? 'd' : 'm'

  return jwt.sign(
    { id: user.id, username: user.username, email: user.email },
    secret,
    {
      expiresIn: `${expiresIn}${unit}`
    }
  )
}

const createSendToken = (
  user: UserType,
  codeStatus: number,
  res: Response,
  next: NextFunction
) => {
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
  const { firstName, lastName, email, password, role } = req.body

  if (!password || !firstName || !lastName || !email)
    return next(
      new AppError(
        'أحد الحقول المطلوبة مفقود: الاسم الأول، الاسم الثاني، البريد الالكتروني، كلمة المرور',
        400
      )
    )

  const hashedPassword = await bcrypt.hash(password, 12)
  const username = `${firstName} ${lastName}`
  const safeRole = !role ? 'user' : role // remember to sanitize body from role.. That's for only create admin account with access token for owner

  const [result] = await pool.query<ResultSetHeader>(
    `
      INSERT INTO users (username, email, password, role)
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
  const token = signToken(newUser, false)
  const url = `http://localhost:3000/confirm-email/${token}`

  await new Email(newUser, url).sendConfirmSignup()

  res.status(200).json({
    status: 'success',
    message: 'تحقق من بريدك الالكتروني لتأكيد حسابك'
  })
})

export const confirmSignupToken = catchAsync(async (req, res, next) => {
  const { token } = req.params

  const decode = jwt.verify(
    token,
    process.env.JWT_ACCESS_SECRET as string
  ) as JwtPayload

  const [userResult] = await pool.query<RowDataPacket[]>(
    `
        SELECT id, username, email, bio, avatar, role, theme, created_at, updated_at, last_login FROM users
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

  createSendToken(user, 200, res, next)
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
      SELECT id, username, email, password, bio, avatar, role, theme, created_at, updated_at, last_login FROM users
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

  createSendToken(user, 200, res, next)
})

export const verifyToken = (token: string): Promise<any> => {
  return new Promise((resolve, rejects) => {
    jwt.verify(
      token,
      process.env.JWT_REFRESH_SECRET as string,
      (err, decode) => {
        if (err) return rejects(err)
        resolve(decode)
      }
    )
  })
}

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

export const restrictTo =
  (...roles: string[]) =>
  (req: RequestHttp, res: Response, next: NextFunction) => {
    const user = req.user as UserType

    if (!user.role || !roles.includes(user.role)) {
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

  createSendToken(user, 200, res, next)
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
      SELECT id, username, email, password, bio, avatar, role, theme FROM users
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

  createSendToken(user, 200, res, next)
})
