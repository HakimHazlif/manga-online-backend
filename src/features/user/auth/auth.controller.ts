import { JwtPayload } from 'jsonwebtoken'
import { Response } from 'express'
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
import { UpdateUserDto } from '../dto/update-user.dto'
import { mailQueue } from '../../../queue/mail.queue'
import { RatingService } from '../../rating/rating.service'
import { ratingService } from '../../rating/rating.module'

export const buildFindUserById = (user: IUser) => ({
  where: { id: user.id },
  include: { role: true }
})

export class AuthController {
  protected readonly ratingService: RatingService = ratingService
  constructor(
    protected readonly authService: AuthService,
    protected readonly userService: UserService,
    protected readonly password: Password,
    protected readonly token: Token
  ) {}

  singup = catchAsync(async (req, res, next) => {
    let createUserDto: CreateUserDto & { roleId: string } = {
      ...req.body,
      roleId: res.locals.roleId // From roleController.getRoleId('User') middleware
    }

    // console.log('Signup: started', createUserDto)

    const result = await this.userService.checkTakenAccount(createUserDto)

    switch (result) {
      case 'email':
        return next(
          new AppError(
            'البريد الالكتروني مستعمل بالفعل. يرجى استعمال بريد الكتروني آخر',
            400
          )
        )
      case 'username':
        return next(
          new AppError('اسم المستخدم مستعمل بالفعل. يرجى استعمال اسم آخر', 400)
        )
    }

    // console.log('Signup: the duplicated account check has been passed')

    // create new user
    const user = await this.userService.createUser(createUserDto)

    // console.log('Signup: the new account has been created', user)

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

    // Prevent a user to send sequent verification. Wait for 2 minutes
    RateLimiter.limitDependOnLastUpdate(user.updatedAt)

    // send verified token to email
    this.sendTokenViaEmail(res, user, 'confirm-signup')
  })

  verifyToken = (
    process: 'signup-verification' | 'update-email-verification'
  ) =>
    catchAsync(async (req, res, next) => {
      const { token } = req.params

      // console.log('verifyToken: token:', token)
      if (!token) return next(new AppError('Token غير صالح', 400))

      // verifies token
      const decoded: string | JwtPayload | null = await this.token.verify(
        token,
        String(configController.jwtVerificationSecret)
      )

      // console.log('verifyToken: decoded:', decoded)

      // We except JwtPayload rather than string.
      // If decoded was a string, we definitely assume there is a problem to decode our token
      if (!decoded || typeof decoded === 'string')
        return next(new AppError('Token غير صالح', 400))

      // returns user if token is correct
      const user = await this.userService.findUser({
        where: { id: decoded.id },
        select: {
          ...safeUserSelector,
          isVerified: true,
          verificationToken: true,
          pendingEmail: true,
          emailChangeToken: true
        }
      })

      // console.log('verifyToken: user is found:', user, {
      //   process,
      //   isVerified: user.isVerified,
      //   verificationToken: user.verificationToken,
      //   pendingEmail: user.pendingEmail,
      //   emailChangeToken: user.emailChangeToken
      // })

      if (!user.verificationToken && process === 'signup-verification')
        return next(
          new AppError(
            'لا يتم حاليًا معالجة أي طلبات لتغيير البريد الإلكتروني.',
            400
          )
        )

      if (user.isVerified && process === 'signup-verification')
        return next(
          new AppError('هذا الحساب موثق بالفعل. يمكنك تسجيل الدخول.', 409)
        )

      if (
        (!user.pendingEmail || !user.emailChangeToken) &&
        process === 'update-email-verification'
      ) {
        return next(
          new AppError(
            'لا يتم حاليًا معالجة أي طلبات لتغيير البريد الإلكتروني.',
            400
          )
        )
      }

      const tokenDB =
        process === 'signup-verification'
          ? user.verificationToken
          : user.emailChangeToken

      if (this.token.tokenHash(token) !== tokenDB) {
        return next(new AppError('الرابط غير صالح أو تم استخدامه مسبقا', 400))
      }

      const expectedEmail =
        process === 'signup-verification' ? user.email : user.pendingEmail

      // console.log('verifyToken: expectedEmail:', {
      //   expectedEmail,
      //   decoded,
      //   pendingEmail: user.pendingEmail,
      //   email: user.email,
      //   process
      // })
      if (decoded.email !== expectedEmail) {
        return next(new AppError('الرابط غير صالح', 400))
      }

      // console.log('verifyToken: All guards and checkes are passed')
      // if returns null
      const {
        verificationToken,
        passwordChangedAt,
        emailChangeToken,
        ...safeUser
      } = user

      req.user = safeUser as IUser
      next()
    })

  confirmSignup = catchAsync(async (req, res, next) => {
    const user = req.user

    if (!user) throw new AppError('لم يتم العثور على أي مستخدم', 404)

    // update user's acount that email verifaction has succeeded
    await this.authService.updateAuth({
      ...buildFindUserById(user),
      update: {
        isVerified: true,
        verificationToken: null
      }
    })

    // I want e2e enviroment to trigger this query
    // only the side effect of this query in unit test must be preveted
    if (process.env.NODE_ENV !== 'test')
      await this.ratingService.mergeRating({
        ipAddress: req.ipAddress,
        userId: user.id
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

    // I want e2e enviroment to trigger this query
    // only the side effect of this query in unit test must be preveted
    if (process.env.NODE_ENV !== 'test')
      await this.ratingService.mergeRating({
        ipAddress: req.ipAddress,
        userId: user.id
      })

    await this.startSession(user, 200, res)
  })

  logout = catchAsync(async (req, res, next) => {
    const user = req.user

    if (!user) throw new AppError('لم يتم العثور على أي مستخدم', 404)

    try {
      await this.authService.clearRefreshTokensFromDB(user.id)
    } catch (error) {
      console.error(error)
      // Don't block logout if DB update fails
    }

    await this.adjournSession(res)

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

    const isExpired =
      typeof unverifiedPayload != 'string' &&
      unverifiedPayload.exp !== undefined &&
      unverifiedPayload.exp <= Math.floor(Date.now() / 1000)

    if (isExpired) {
      return next(new AppError('انتهت صلاحية رمز التحديث.', 401))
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
      await this.adjournSession(res)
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
        throw new AppError('عدم توافق رمز التحديث', 403)
      }
    } catch (error) {
      await this.authService.clearRefreshTokensFromDB(user.id)

      await this.adjournSession(res)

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

    RateLimiter.limitDependOnLastUpdate(user.updatedAt)

    const updatedUser = await this.userService.updateUser(user, { username })

    await this.startSession(updatedUser, 200, res)
  })

  sendUpdateEmailToken = catchAsync(async (req, res, next) => {
    const user = req.user
    const { email: newEmail } = req.body

    if (!user) return next(new AppError('لم يتم العثور على المستخدم', 404))

    const existingUser = await this.userService.findPotentialUser({
      email: newEmail
    })

    if (existingUser)
      return next(new AppError('هذا البريد الالكتروني موجود بالفعل', 400))

    const userClone = {
      ...user,
      pendingEmail: newEmail
    }

    // Rate limit
    RateLimiter.limitDependOnLastUpdate(user.updatedAt)

    this.sendTokenViaEmail(res, userClone, 'confirm-update-email')
  })

  confirmUpdateEamil = catchAsync(async (req, res, next) => {
    const user = req.user

    if (!user) return next(new AppError('لم يتم العثور على المستخدم', 404))

    if (!user.pendingEmail) {
      return next(
        new AppError(
          'لا يتم حاليًا معالجة أي طلبات لتغيير البريد الإلكتروني.',
          400
        )
      )
    }

    // update user's acount that email verifaction has succeeded
    const verifiedUser = await this.authService.updateAuth({
      ...buildFindUserById(user),
      update: {
        email: user.pendingEmail,
        pendingEmail: null,
        emailChangeToken: null,
        refreshToken: null // invalidate all sessions
      }
    })

    // send cookies and response
    await this.startSession(verifiedUser, 200, res)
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

    const user: IUser | null = await this.userService.findPotentialUser([
      { email },
      { username: email }
    ])

    if (!user) {
      return sendGenericResponse()
    }

    if (user.authProvider) {
      throw new AppError(
        'لا يمكن تعيين كلمة مرور لحساب مرتبط بخدمة تسجيل دخول خارجية',
        400
      )
    }

    const { hashedResetToken, passwordResetExpires, resetToken } =
      await this.token.generatePasswordResetToken()

    await this.authService.updateAuth({
      ...buildFindUserById(user),
      update: {
        passwordResetToken: hashedResetToken,
        passwordResetExpires
      }
    })

    await mailQueue.add('send-mail', {
      username: user.username,
      email: user.email,
      token: resetToken,
      template: TemplateNames.passwordReset,
      userId: user.id,
      // Same shape the old synchronous catch block used to apply.
      resetOnFailure: {
        passwordResetToken: null,
        passwordResetExpires: null
      }
    })

    return sendGenericResponse()
  })

  resetPassword = catchAsync(async (req, res, next) => {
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

    throwInactiveUserError(user)
    throwUnverifiedUserError(user)

    const updatedUser = await this.authService.updatePassword(user, password)

    new OkResponse(
      res,
      { email: updatedUser.email },
      'تم تغيير كلمة المرور بنجاح. يرجى تسجيل الدخول مجددا'
    ).send()
  })

  updatePassword = catchAsync(async (req, res, next) => {
    const user = req.user
    const { newPassword } = req.body

    if (!user) return next(new AppError('لم يتم العثور على المستخدم', 404))

    const updatedUser = await this.authService.updatePassword(user, newPassword)

    // All session are no longer valid. Allow user to login again
    new OkResponse(
      res,
      { email: updatedUser.email },
      'تم تغيير كلمة المرور بنجاح. يرجى تسجيل الدخول مجددا'
    ).send()
  })

  verifyPassword = catchAsync(async (req, res, next) => {
    const user = req.user
    const { currentPassword } = req.body

    if (!user) return next(new AppError('لم يتم العثور على المستخدم', 404))

    const userDB = await this.userService.findUser({
      where: { id: user.id },
      select: { password: true, authProvider: true }
    })

    if (!userDB) return next(new AppError('لم يتم العثور على المستخدم', 404))

    if (userDB.authProvider || !userDB.password) {
      throw new AppError(
        'لا يمكن تعيين كلمة مرور لحساب مرتبط بخدمة تسجيل دخول خارجية',
        400
      )
    }

    const isPasswordCorrect = await this.password.correctPassword(
      currentPassword,
      userDB.password
    )
    if (!isPasswordCorrect)
      return next(new AppError('كلمة مرورك الحالية خاطئة', 401))

    req.user = user
    next()
  })

  protected async adjournSession(res: Response) {
    const expiredCookieOptions = {
      expires: new Date(Date.now() + 10 * 1000),
      httpOnly: true,
      maxAge: 0,
      secure: configController.nodeEnv === 'production',
      sameSite: 'strict' as const
    }

    res.cookie('accessToken', 'loggedout', expiredCookieOptions)
    res.cookie('refreshToken', 'loggedout', expiredCookieOptions)
  }

  protected async startSession(user: IUser, codeStatus: number, res: Response) {
    const accessToken = this.token.generateAccessToken(user)
    const { token: refreshToken, family } =
      this.token.generateRefreshToken(user)

    const hashedRefreshToken = this.token.tokenHash(refreshToken)

    const updatedUser = await this.authService.updateAuth({
      ...buildFindUserById(user),
      update: {
        refreshToken: hashedRefreshToken,
        refreshTokenFamily: family,
        refreshTokenIssuedAt: new Date()
      }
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

    // TODO: eliminate using this class. That was only for Postman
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
    process: 'confirm-signup' | 'confirm-update-email'
  ) => {
    const expectedEmail: string =
      process === 'confirm-update-email' ? user.pendingEmail! : user.email
    const token = this.token.generateVerificationToken({
      ...user,
      email: expectedEmail
    })
    const hashedToken = this.token.tokenHash(token)

    // console.log('sendTokenViaEmail:', { token, hashedToken })

    const updateUserDto: { update: UpdateUserDto; reset: UpdateUserDto } =
      process === 'confirm-signup'
        ? {
            update: { verificationToken: hashedToken },
            reset: { verificationToken: null }
          }
        : {
            update: {
              pendingEmail: user.pendingEmail,
              emailChangeToken: hashedToken
            },
            reset: { pendingEmail: null, emailChangeToken: null }
          }

    const updated = await this.userService.updateUser(
      user,
      updateUserDto.update
    )

    // console.log('sendTokenViaEmail: the account has been updated', updated)

    await mailQueue.add('send-mail', {
      username: user.username,
      email: user.email,
      pendingEmail: user.pendingEmail,
      token,
      template:
        process === 'confirm-signup'
          ? TemplateNames.confirmSignup
          : TemplateNames.confirmUpdateEmail,
      userId: user.id,
      resetOnFailure: updateUserDto.reset
    })

    new AcceptedResponse(
      res,
      { email: expectedEmail },
      `إذا كان هذا الحساب موجودًا، فقد تم إرسال بريد إلكتروني إلى ${expectedEmail} للتحقق.`
    ).send()
  }

  // middleware
  authProtect = catchAsync(async (req, res, next) => {
    const token = req.cookies.accessToken

    if (!token)
      return next(
        new AppError('انتهت جلسة المصادقة. يرجى تسجيل الدخول من جديد', 401)
      )

    const decoded: string | JwtPayload | null = await this.token.verify(
      token,
      configController.jwtAccessSecret
    )

    // We except JwtPayload rather than string.
    // If decoded was a string, we definitely assume there is a problem to decode our token
    if (!decoded || typeof decoded == 'string')
      return next(new AppError('Token غير صالح', 401))

    const user = await this.userService.findPotentialUser({
      id: decoded.id
    })

    if (!user)
      return next(
        new AppError(
          'تعذر العثور على المستخدم. قد تكون الجلسة منتهية الصلاحية.',
          401
        )
      )

    throwInactiveUserError(user)
    throwUnverifiedUserError(user)
    throwIfPasswordChangedAfterToken(user, decoded.iat)

    req.user = user
    next()
  })

  // this middleware used to get the client data for comments. if they not registered then the handler consider them as guest.
  getCurrentUser = catchAsync(async (req, res, next) => {
    const token = req.cookies.accessToken

    if (!token) return next()

    const decoded: string | JwtPayload | null = await this.token.verify(
      token,
      configController.jwtAccessSecret
    )

    if (!decoded || typeof decoded === 'string') return next()

    const user = await this.userService.findActiveVerifiedUser({
      id: decoded.id
    })

    if (!user) return next()

    if (isPasswordChangedAfterToken(user, decoded.iat)) return next()

    req.user = user
    next()
  })
}
