import { JwtPayload } from 'jsonwebtoken'
import { Response } from 'express'
import RequestHttp from '../types/request.types'
import AppError from '../utils/appError.class'
import catchAsync from '../utils/catchAsync'
import 'dotenv/config'
import { UserService } from '../services/user.service'
import { CreateUserDto } from '../dtos/user/create-user.dto'
import { UserResponseDto } from '../dtos/user/user-response.dto'
import { Password } from '../utils/password.class'
import { Token } from '../utils/token.class'
import { AuthService } from '../services/auth.service'
import { emailController } from '../config/instances'
import {
  SendConfirmSignup,
  SendPasswordReset
} from '../utils/sendTemplate.class'

export class AuthController {
  constructor(
    private readonly userService: UserService,
    private readonly authService: AuthService,
    private readonly password: Password,
    private readonly token: Token
  ) {}

  singup = catchAsync(async (req, res, next) => {
    let createUserDto: CreateUserDto = req.body

    // hashed password
    const hashedPassword: string = await this.password.hashPassword(
      createUserDto.password
    )

    createUserDto = {
      ...createUserDto,
      password: hashedPassword
    }

    // create new user
    const user = await this.userService.createUser(createUserDto)

    // send verified token to email
    const token = this.token.signToken(user, false)
    const url = `${req.protocol}://${req.get('host')}/confirm-signup/${token}`

    await new SendConfirmSignup(emailController, user, url).send()

    // response
    res.status(200).json({
      status: 'success',
      message: 'Check your email to confirm your account'
    })
    // this.createSendToken(user, 201, res)
  })

  confirmSignupToken = catchAsync(async (req, res, next) => {
    const { token } = req.params

    // verifies token
    const decoded: JwtPayload | undefined = (await this.token.verifyToken(
      token,
      String(process.env.JWT_ACCESS_SECRET)
    )) as JwtPayload | undefined

    if (!decoded) return next(new Error('Invalid token'))

    // returns user if token is correct
    const user = await this.userService.findUserById({
      id: decoded.id,
      isSignup: true
    })

    // if returns null
    if (!user) return next(new AppError('لم يعثر على المستخدم', 404))

    // update user's acount that email verifaction has succeeded
    const verifiedUser = await this.userService.updateUser(user, {
      isVerified: 1
    })

    // send cookies and response
    this.createSendToken(verifiedUser, 200, res)
  })

  login = catchAsync(async (req, res, next) => {
    const { email, password } = req.body

    // must put this check in middleware instead here
    if (!email || !password) {
      return next(
        new AppError(
          'أحد الحقول المطلوبة مفقود: البريد الالكتروني أو كلمة المرور',
          400
        )
      )
    }

    const user = await this.authService.validateLogin(email, password)

    if (!user)
      return next(
        new AppError(
          'بيانات اعتماد غير صالحة. رجاء أدخل بريد الكتروني وكلمة مرور صالحين',
          401
        )
      )

    this.createSendToken(user, 200, res)
  })

  refreshAccessToken = catchAsync(async (req, res, next) => {
    const user = req.user
    const accessToken = user && this.token.signToken(user, false)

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
    try {
      const user = await this.userService.findUserByEmailOrUsername(
        req.body.email
      )

      const newToken = await this.token.generatePasswordResetToken()

      await this.userService.updateUser(user, {
        passwordResetToken: newToken.hashedResetToken,
        passwordResetExpires: newToken.passwordResetExpires
      })

      const resetURL = `${req.protocol}://${req.get('host')}/api/v4/users/resetPassword/${newToken.resetToken}`

      await new SendPasswordReset(emailController, user, resetURL).send()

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

    const hashedToken = this.token.tokenHash(req.params.token)

    const user = await this.authService.findUserByResetToken(hashedToken)

    if (!user)
      return next(new AppError('الرمز المميز غير صالح أو انتهت صلاحيته', 400))

    const updatedUser = await this.authService.updatePassword(user, password)

    this.createSendToken(updatedUser, 200, res)
  })

  updatePassword = catchAsync(async (req, res, next) => {
    const id = req.user?.id
    const { currentPassword, newPassword } = req.body

    const user = id
      ? await this.userService.findUserById({ id, addPassword: true })
      : null

    if (!user || !user.password)
      return next(
        new AppError('جلستك منتهية الصلاحية. رجاء سجل الدخول مرة أخرى', 404)
      )

    const correctPassword = this.password.correctPassword(
      currentPassword,
      user.password
    )

    if (!correctPassword)
      return next(new AppError('كلمة مرورك الحالية خاطئة', 401))

    const updatedUser = await this.authService.updatePassword(user, newPassword)

    this.createSendToken(updatedUser, 200, res)
  })

  private createSendToken(
    user: UserResponseDto,
    codeStatus: number,
    res: Response
  ) {
    const accessToken = this.token.signToken(user, false)
    const refreshToken = this.token.signToken(user, true)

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

    const decoded: JwtPayload | undefined = (await this.token.verifyToken(
      token
    )) as JwtPayload | undefined

    if (!decoded) return next(new Error('Invalid token'))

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
}
