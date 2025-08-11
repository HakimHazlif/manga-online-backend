import jwt, { JwtPayload } from 'jsonwebtoken'
import crypto from 'crypto'
import { Response } from 'express'
import RequestHttp from '../types/request.types'
import AppError from '../utils/appError'
import catchAsync from '../utils/catchAsync'
import 'dotenv/config'
import Email from '../utils/email'
import { UserService } from '../services/user.service'
import { CreateUserDto } from '../dtos/user/create-user.dto'
import { UserResponseDto } from '../dtos/user/user-response.dto'

export class UserContoller {
  private userService = new UserService()

  singup = catchAsync(async (req, res, next) => {
    const createUserDto: CreateUserDto = req.body
    const user = await this.userService.createUser(createUserDto)

    const token = this.userService.signToken(user, false)
    const url = `${req.protocol}://${req.get('host')}/confirm-signup/${token}`

    await new Email(user, url).sendConfirmSignup()

    res.status(200).json({
      status: 'success',
      message: 'Check your email to confirm your account'
    })
    // this.createSendToken(user, 201, res)
  })

  confirmSignupToken = catchAsync(async (req, res, next) => {
    const { token } = req.params

    const decode = jwt.verify(
      token,
      process.env.JWT_ACCESS_SECRET as string
    ) as JwtPayload

    const user = await this.userService.findUserById({
      id: decode.id,
      isSignup: true
    })

    if (!user) return next(new AppError('لم يعثر على المستخدم', 404))

    const verifiedUser = await this.userService.updateUser(user, {
      isVerified: 1
    })

    this.createSendToken(verifiedUser, 200, res)
  })

  login = catchAsync(async (req, res, next) => {
    const { email, password } = req.body

    if (!email || !password) {
      return next(
        new AppError(
          'أحد الحقول المطلوبة مفقود: البريد الالكتروني أو كلمة المرور',
          400
        )
      )
    }

    const user = await this.userService.validateLogin(email, password)

    if (!user)
      return next(
        new AppError(
          'بيانات اعتماد غير صالحة. رجاء أدخل بريد الكتروني وكلمة مرور صالحة',
          401
        )
      )

    this.createSendToken(user, 200, res)
  })

  refreshAccessToken = catchAsync(async (req, res, next) => {
    const user = req.user
    const accessToken = user && this.userService.signToken(user, false)

    res.status(200).json({
      status: 'success',
      data: {
        user
      },
      accessToken
    })
  })

  logout = (req: RequestHttp, res: Response) => {
    res.cookie('jwt', 'loggedout', {
      expires: new Date(Date.now() + 10 + 1000),
      httpOnly: true
    })
    res.status(200).json({ status: 'success', message: 'تسجيل الخروج نجح' })
  }

  forgetPassword = catchAsync(async (req, res, next) => {
    const user = await this.userService.findUserByEmailOrUsername(
      req.body.email
    )

    const resetToken = await this.userService.createPasswordResetToken(user)

    try {
      const resetURL = `${req.protocol}://${req.get('host')}/api/v4/users/resetPassword/${resetToken}`

      await new Email(user, resetURL).sendPasswordReset()

      res.status(200).json({
        status: 'success',
        message: 'تم إرسال الرمز المميز إلى البريد الالكتروني'
      })
    } catch (error) {
      console.log(error)
      return next(
        new AppError(
          'ثمة خطأ وقع خلال إرسال البريد الالكتروني. رجاء حاول مرة أخرى',
          500
        )
      )
    }
  })

  resetPassword = catchAsync(async (req, res, next) => {
    const { password } = req.body

    const hashedToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex')

    const user = await this.userService.findUserByResetToken(hashedToken)

    if (!user)
      return next(new AppError('الرمز المميز غير صالح أو انتهت صلاحيته', 400))

    const updatedUser = await this.userService.updatePassword(user, password)

    this.createSendToken(updatedUser, 200, res)
  })

  updatePassword = catchAsync(async (req, res, next) => {
    const id = req.user?.id
    const { currentPassword, newPassword } = req.body

    const user = id
      ? await this.userService.findUserById({ id, addPassword: true })
      : null

    if (!user)
      return next(
        new AppError('جلستك منتهية الصلاحية. رجاء سجل الدخول مرة أخرى', 404)
      )

    const correctPassword = user.password
      ? this.userService.correctPassword(currentPassword, user.password)
      : false

    if (!correctPassword)
      return next(new AppError('كلمة مرورك الحالية خاطئة', 401))

    const updatedUser = await this.userService.updatePassword(user, newPassword)

    this.createSendToken(updatedUser, 200, res)
  })

  private createSendToken(
    user: UserResponseDto,
    codeStatus: number,
    res: Response
  ) {
    const accessToken = this.userService.signToken(user, false)
    const refreshToken = this.userService.signToken(user, true)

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

  authProtect = catchAsync(async (req, res, next) => {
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

    const decoded = await this.userService.verifyToken(token)

    const user = await this.userService.findUserById({ id: decoded.id })

    if (!user)
      return next(
        new AppError(
          'تعذر العثور على المستخدم. قد تكون الجلسة منتهية الصلاحية.',
          401
        )
      )

    req.user = user
    next()
  })

  checkRequirePasswordFields = catchAsync(async (req, res, next) => {
    const { currentPassword, newPassword } = req.body

    if (!currentPassword || !newPassword)
      return next(
        new AppError(
          'أحد الحقول المطلوبة مفقود: كلمة المرور الحالية أو كلمة المرور الجديدة',
          401
        )
      )

    if (currentPassword === newPassword)
      return next(
        new AppError('كلمتا المرور متطابقان. قدم كلمة مرور جديدة', 400)
      )

    next()
  })
}
