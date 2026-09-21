import { JwtPayload } from 'jsonwebtoken'
import { Response } from 'express'
import HttpRequest from '../../../common/interfaces/HttpRequest'
import AppError from '../../../utils/error/AppError'
import catchAsync from '../../../utils/catchAsync'
import 'dotenv/config'
import { UserService } from '../user.service'
import { CreateUserDto } from '../dto/create-user.dto'
import { UserResponseDto } from '../dto/user-response.dto'
import { Password } from './utils/Password'
import { Token } from './utils/Token'
import { AuthService } from './auth.service'
import { configController } from '../../../config/instances'

import { AcceptedResponse } from '../../../utils/response/AcceptedResponse'
import { TemplateNames } from '../../../utils/mail/MailTemplate'
import { OkResponse } from '../../../utils/response/OkResponse'
import { ResponseWithToken } from '../../../utils/response/ResponseWithToken'
import { MailProcessor } from '../../../utils/mail/MailProcessor'
import {
  isPasswordChangedAfterToken,
  throwIfPasswordChangedAfterToken
} from './utils/password.helper'
import { RateLimiter } from '../../../utils/rateLimiter'
import { IUser } from '../user.interface'
import { safeUserSelector } from '../../../adapters/prisma/selectors/user.selector'
import {
  throwInactiveUserError,
  throwUnverifiedUserError
} from '../../../utils/error/errors.helper'

// Task: add default role as a user during regitering, either in auth or Oauth

export class AuthController {
  constructor(
    protected readonly authService: AuthService,
    protected readonly userService: UserService,
    protected readonly password: Password,
    protected readonly token: Token
  ) {}

  singup = catchAsync(async (req, res, next) => {
    let createUserDto: CreateUserDto & { roleId: string } = req.body

    await this.userService.checkTakenAccount(createUserDto)

    // hashed password
    const hashedPassword: string = await this.password.hashPassword(
      createUserDto.password
    )

    createUserDto = {
      ...createUserDto,
      password: hashedPassword,
      roleId: res.locals.roleId // From roleController.getRoleId('User') middleware
    }
    // create new user
    const user = await this.userService.createUser(createUserDto)

    // send verified token to email
    this.sendTokenViaEmail(res, user, 'confirm-signup')
  })

  resendVerification = catchAsync(async (req, res, next) => {
    const { email } = req.body

    if (!email)
      return next(
        new AppError('حقل إدخال الاسم أو البريد الالكتروني مطلوب', 400)
      )

    let user = await this.userService.findUser({
      where: [{ email: email }, { username: email }]
    })

    if (!user)
      return next(
        new AppError(
          'لم يتم العثور على مستخدم يطابق هذا الاسم أو البريد الالكتروني',
          404
        )
      )

    if (user.isVerified) {
      return next(
        new AppError('هذا الحساب موثق بالفعل. يمكنك تسجيل الدخول.', 409)
      )
    }

    RateLimiter.limitDependOnLastUpdate(user.updatedAt)

    // send verified token to email
    this.sendTokenViaEmail(res, user, 'confirm-signup')
  })

  // Task: remove this method after ensuring that it is not used
  resendToken = catchAsync(async (req, res, next) => {
    const { email, newEmail, process } = req.body

    let user = await this.userService.findUser({
      where: [{ email: email }, { username: email }]
    })

    if (!user)
      return next(
        new AppError(
          'لم يتم العثور على مستخدم يطابق هذا الاسم أو البريد الالكتروني',
          404
        )
      )

    if (newEmail && process === 'confirm-update-email')
      user = {
        ...user,
        email: newEmail
      }

    this.sendTokenViaEmail(res, user, process)
  })

  verifySendedToken = catchAsync(async (req, res, next) => {
    const { token } = req.params

    if (!token) return next(new AppError('Token غير صالح', 400))

    // verifies token
    const decoded: JwtPayload | null = await this.token.verify(
      token,
      String(configController.jwtAccessSecret)
    )

    if (!decoded) return next(new AppError('انتهت صلاحية الـToken', 400))
    if (!decoded.exp) return next(new AppError('Token غير صالح', 400))

    // returns user if token is correct
    const user = await this.userService.findUserById(decoded.id)

    if (user.isVerified)
      return next(
        new AppError('هذا الحساب موثق بالفعل. يمكنك تسجيل الدخول.', 409)
      )

    if (this.token.tokenHash(token) !== user.verificationToken) {
      return next(new AppError('الرابط غير صالح أو تم استخدامه مسبقا', 400))
    }

    if (decoded.email !== user.email) {
      return next(new AppError('الرابط غير صالح', 400))
    }

    // if returns null
    req.user = user
    res.locals.email = decoded.email
    next()
  })

  confirmSignup = catchAsync(async (req, res, next) => {
    const user = req.user

    if (!user) throw new AppError('لم يتم العثور على أي مستخدم', 404)

    // update user's acount that email verifaction has succeeded
    const verifiedUser = await this.authService.updateAuth(user, {
      isVerified: true,
      verificationToken: null
    })

    new OkResponse(res, {
      message: 'تم التحقق من البريد الإلكتروني بنجاح. يمكنك الآن تسجيل الدخول.'
    }).send()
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

    await this.startSession(user, 200, res)
  })

  logout = catchAsync(async (req, res, next) => {
    const user = req.user

    if (!user) throw new AppError('لم يتم العثور على أي مستخدم', 404)

    try {
      await this.authService.updateAuth(user, {
        refreshToken: null,
        refreshTokenFamily: null,
        refreshTokenIssuedAt: null
      })
    } catch (error) {
      console.error(error)
      // Don't block logout if DB update fails
    }

    res.cookie('refreshToken', 'loggedout', {
      expires: new Date(Date.now() + 10 + 1000),
      maxAge: 0,
      httpOnly: true
    })

    new OkResponse(res, undefined, 'تم تسجيل الخروج بنجاح').send()
  })

  refreshToken = catchAsync(async (req, res, next) => {
    const refreshToken = req.cookies.refreshToken

    if (!refreshToken)
      return next(new AppError('لم يتم توفير رمز التحديث.', 401))

    const unverifiedPayload = this.token.decode(refreshToken)

    if (!unverifiedPayload) {
      return next(new AppError('رمز التحديث غير صالح', 401))
    }

    const userId =
      typeof unverifiedPayload != 'string' ? unverifiedPayload?.id : null
    if (!userId) {
      return next(new AppError('رمز التحديث غير صالح', 401))
    }

    const user = await this.userService.findUser({
      where: { id: userId },
      select: {
        ...safeUserSelector,
        refreshToken: true,
        refreshTokenFamily: true,
        role: true
      }
    })

    throwInactiveUserError(user)
    throwUnverifiedUserError(user)

    if (!user.refreshToken) {
      res.cookie('refreshToken', 'loggedout', {
        expires: new Date(Date.now() + 10 + 1000),
        maxAge: 0,
        httpOnly: true
      })
      return next(
        new AppError('انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.', 401)
      )
    }

    try {
      const decoded = this.token.verify(
        refreshToken,
        configController.jwtRefreshSecret
      )

      if (!decoded) {
        throw new AppError('رمز التحديث غير صالح أو انتهت صلاحيته', 401)
      }

      if (!this.token.compareTokens(refreshToken, user.refreshToken)) {
        throw new AppError(
          'عدم توافق رمز التحديث – هجوم إعادة استخدام محتمل',
          403
        )
      }
    } catch (error) {
      await this.authService.updateAuth(user, {
        refreshToken: null,
        refreshTokenFamily: null,
        refreshTokenIssuedAt: null
      })

      res.cookie('refreshToken', 'loggedout', {
        expires: new Date(Date.now() + 10 + 1000),
        maxAge: 0,
        httpOnly: true
      })

      return error instanceof AppError
        ? next(error)
        : next(
            new AppError(
              'تم اكتشاف جلسة غير صالحة. يرجى تسجيل الدخول مرة أخرى.',
              401
            )
          )
    }

    return await this.startSession(user, 200, res)
  })

  updateUsername = catchAsync(async (req, res, next) => {
    const user = req.user
    const { username } = req.body

    if (!user) return next(new AppError('لم يتم العثور على المستخدم', 404))

    const existingUser = await this.userService.findPotentialUser({ username })

    if (existingUser) return next(new AppError('هذا الاسم موجود بالفعل', 400))

    const updatedUser = await this.userService.updateUser(user, { username })

    await this.startSession(updatedUser, 200, res)
  })

  sendUpdateEmailToken = catchAsync(async (req, res, next) => {
    const user = req.user
    const { email } = req.body

    if (!user) return next(new AppError('لم يتم العثور على المستخدم', 404))

    const existingUser = await this.userService.findPotentialUser({ email })

    if (existingUser)
      return next(new AppError('هذا البريد الالكتروني موجود بالفعل', 400))

    const userClone = {
      ...user,
      email
    }

    this.sendTokenViaEmail(res, userClone, 'confirm-update-email', user.email)
  })

  confirmUpdateEamil = catchAsync(async (req, res, next) => {
    const user = req.user
    const { email } = res.locals

    if (!user) return next(new AppError('لم يتم العثور على المستخدم', 404))

    // update user's acount that email verifaction has succeeded
    const verifiedUser = await this.authService.updateAuth(user, {
      email
    })

    // send cookies and response
    await this.startSession(verifiedUser, 201, res)
  })

  passwordForget = catchAsync(async (req, res, next) => {
    // don't forget to not allow a user has OAuth provider to update password
    const { email } = req.body

    const sendGenericResponse = () =>
      new AcceptedResponse(
        res,
        { email },
        'إذا كان هذا البريد الالكتروني مسجلاً لدينا، فسيتم إرسال رابط إعادة تعيين كلمة المرور إليه'
      ).send()

    const user: IUser | null = await this.userService.findActiveVerifiedUser([
      { email },
      { username: email }
    ])

    if (!user || user.authProvider) {
      return sendGenericResponse()
    }

    const { hashedResetToken, passwordResetExpires, resetToken } =
      await this.token.generatePasswordResetToken()

    await this.authService.updateAuth(user, {
      passwordResetToken: hashedResetToken,
      passwordResetExpires
    })

    try {
      await new MailProcessor(new UserResponseDto(user), resetToken).sendMail(
        TemplateNames.passwordReset
      )
    } catch (e) {
      await this.authService.updateAuth(user, {
        passwordResetToken: null,
        passwordResetExpires: null
      })

      throw new AppError(
        'تعذر إرسال البريد الإلكتروني. يرجى المحاولة مرة أخرى لاحقاً.',
        500
      )
    }

    return sendGenericResponse()
  })

  resetPassword = catchAsync(async (req, res, next) => {
    // don't forget to not allow a user has OAuth provider to update password
    const { token } = req.params
    const { password } = req.body

    if (!token) return next(new AppError('رمز Token غير صالح', 400))

    const hashedToken = this.token.tokenHash(req.params.token)

    const user = await this.authService.findUserByResetToken(hashedToken)

    if (!user)
      return next(new AppError('رمز Token غير صالح أو انتهت صلاحيته', 400))

    if (user.authProvider) {
      throw new AppError(
        'لا يمكن تعيين كلمة مرور لحساب مرتبط بخدمة تسجيل دخول خارجية',
        400
      )
    }

    const updatedUser = await this.authService.updatePassword(user, password)

    new OkResponse(
      res,
      { email: updatedUser.email },
      'تم تغيير كلمة المرور بنجاح'
    ).send()
  })

  updatePassword = catchAsync(async (req, res, next) => {
    const user = req.user
    const { newPassword } = req.body

    if (!user) return next(new AppError('لم يتم العثور على المستخدم', 404))

    const updatedUser = await this.authService.updatePassword(user, newPassword)

    await this.startSession(updatedUser, 200, res)
  })

  verifyPassword = catchAsync(async (req, res, next) => {
    let user = req.user
    const { currentPassword } = req.body

    user = user?.id
      ? await this.userService.findUserById(user.id, { addPassword: true })
      : undefined

    if (!user || !user.password)
      return next(
        new AppError('جلستك منتهية الصلاحية. رجاء سجل الدخول مرة أخرى', 404)
      )

    const isPasswordCorrect = await this.password.correctPassword(
      currentPassword,
      user.password
    )
    if (!isPasswordCorrect)
      return next(new AppError('كلمة مرورك الحالية خاطئة', 401))

    user.password = null
    req.user = user
    next()
  })

  protected async startSession(user: IUser, codeStatus: number, res: Response) {
    const accessToken = this.token.generateAccessToken(user)
    const { token: refreshToken, family } =
      this.token.generateRefreshToken(user)

    const hashedRefreshToken = this.token.tokenHash(refreshToken)

    const updatedUser = await this.authService.updateAuth(user, {
      refreshToken: hashedRefreshToken,
      refreshTokenFamily: family,
      refreshTokenIssuedAt: new Date()
    })

    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: configController.nodeEnv === 'production',
      sameSite: 'strict',
      maxAge: Number(configController.jwtAccessExpiration) * 60 * 1000
    })

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: configController.nodeEnv === 'production',
      sameSite: 'strict',
      maxAge:
        Number(configController.jwtRefreshExpiration) * 24 * 60 * 60 * 1000
    })

    // Task: eliminate using this class. That was only for Postman
    new ResponseWithToken(
      res,
      codeStatus,
      new UserResponseDto(updatedUser),
      accessToken,
      refreshToken
    ).send()
  }

  private sendTokenViaEmail = async (
    res: Response,
    user: IUser,
    process: 'confirm-signup' | 'confirm-update-email',
    currentEmail?: string
  ) => {
    const token = this.token.generateVerificationToken(user)

    try {
      await this.userService.updateUser(user, {
        verificationToken: this.token.tokenHash(token)
      })

      const mailProcessor = new MailProcessor(new UserResponseDto(user), token)

      if (process === 'confirm-signup')
        await mailProcessor.sendMail(TemplateNames.confirmSignup)
      else if (process === 'confirm-update-email')
        await mailProcessor.sendMail(
          TemplateNames.confirmUpdateEmail,
          currentEmail
        )
    } catch (e) {
      await this.userService.updateUser(user, { verificationToken: null })

      throw new AppError(
        'تعذر إرسال البريد الإلكتروني. يرجى المحاولة مرة أخرى لاحقاً.',
        500
      )
    }

    new AcceptedResponse(
      res,
      'إذا كان هذا الحساب موجودًا، فقد تم إرسال بريد إلكتروني للتحقق.'
    ).send()
  }

  private refreshAccessToken = async (user: IUser, res: Response) => {
    const accessToken = user && this.token.generateAccessToken(user)

    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: configController.nodeEnv === 'production',
      sameSite: 'strict',
      maxAge: Number(configController.jwtAccessExpiration) * 60 * 1000
    })

    new OkResponse(res, new UserResponseDto(user)).send()
  }

  authProtect = catchAsync(async (req, res, next) => {
    let token

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1]
    } else if (req.cookies?.refreshToken) {
      token = req.cookies.accessToken
    }

    if (!token)
      return next(
        new AppError('تعذر العثور على المستخدم. يرجى تسجيل الدخول من جديد', 401)
      )

    const decoded: JwtPayload | undefined = (await this.token.verify(
      token,
      configController.jwtAccessSecret
    )) as JwtPayload | undefined

    if (!decoded) return next(new AppError('Token غير صالح', 401))

    const user = await this.userService.findActiveVerifiedUser({
      id: decoded.id
    })

    if (!user)
      return next(
        new AppError(
          'تعذر العثور على المستخدم. قد تكون الجلسة منتهية الصلاحية.',
          401
        )
      )

    throwIfPasswordChangedAfterToken(user, decoded.iat)

    req.user = user
    next()
  })

  getCurrentUser = catchAsync(async (req, res, next) => {
    let token

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1]
    } else if (req.cookies?.refreshToken) {
      token = req.cookies.accessToken
    }

    if (!token) return next()

    const decoded: JwtPayload | undefined = (await this.token.verify(
      token,
      configController.jwtAccessSecret
    )) as JwtPayload | undefined

    if (!decoded) return next()

    const user = await this.userService.findActiveVerifiedUser({
      id: decoded.id
    })

    if (!user) return next()

    if (isPasswordChangedAfterToken(user, decoded.iat)) return next()

    req.user = user
    next()
  })
}
