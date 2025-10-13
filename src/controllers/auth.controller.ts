import { JwtPayload } from 'jsonwebtoken'
import { Response } from 'express'
import RequestHttp from '../types/request'
import AppError from '../utils/appError.class'
import catchAsync from '../utils/catchAsync'
import 'dotenv/config'
import { UserService } from '../services/user.service'
import { CreateUserDto } from '../dtos/user/create-user.dto'
import { UserResponseDto } from '../dtos/user/user-response.dto'
import { Password } from '../utils/password.class'
import { Token } from '../utils/token.class'
import { AuthService } from '../services/auth.service'
import { configController, emailController } from '../config/instances'
import {
  SendConfirmSignup,
  SendConfirmUpdateEmail,
  SendPasswordReset
} from '../utils/sendTemplate.class'
import {
  AcceptedResponse,
  OkResponse,
  ResponseWithToken
} from '../utils/successfulResponse.class'
import crypto from 'crypto'
import { GoogleOAuthProvider } from '../utils/googleOAuth.class'
import { OAuthProviders } from '../types/user.enum'
import { Not } from 'typeorm'
import { XOAuthProvider } from '../utils/xOAuth.class'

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
    res.locals.process = 'confirm-signup'
    this.sendTokenViaEmail(req, res, user)
  })

  resendToken = catchAsync(async (req, res, next) => {
    const { email, newEmail, process } = req.body

    let user = await this.userService.findUserByEmailOrUsername(email)

    if (!user)
      return next(
        new AppError('Not find a user with that email or username', 404)
      )

    if (newEmail && process === 'update-email')
      user = {
        ...user,
        email: newEmail
      }

    this.sendTokenViaEmail(req, res, user)
  })

  verifySendedToken = catchAsync(async (req, res, next) => {
    const { token } = req.params

    // verifies token
    const decoded: JwtPayload | undefined = (await this.token.verifyToken(
      token,
      String(configController.jwtAccessSecret)
    )) as JwtPayload | undefined

    if (!decoded) return next(new Error('Invalid token'))

    // returns user if token is correct
    const user = await this.userService.findUserById({
      id: decoded.id,
      isSignup: true
    })

    // if returns null
    if (!user) return next(new AppError('Not find a user', 404))

    req.user = user
    res.locals.email = decoded.email
    next()
  })

  confirmSignup = catchAsync(async (req, res, next) => {
    const user = req.user as UserResponseDto

    // update user's acount that email verifaction has succeeded
    const verifiedUser = await this.authService.updateAuth(user, {
      isVerified: true
    })

    // send cookies and response
    await this.createSendToken(verifiedUser, 201, res)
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

    await this.createSendToken(user, 200, res)
  })

  getGoogleAuthUrl = catchAsync(async (req, res, next) => {
    const state = Buffer.from(
      JSON.stringify({
        provider: 'google',
        Timestamp: Date.now(),
        random: crypto.randomBytes(16).toString('hex')
      })
    ).toString('base64')

    const options = {
      redirect_uri: configController.googleRedirectUri,
      client_id: configController.googleClientId,
      access_type: 'offline',
      response_type: 'code',
      prompt: 'consent',
      scope: [
        'https://www.googleapis.com/auth/userinfo.profile',
        'https://www.googleapis.com/auth/userinfo.email'
      ].join(' '),
      state
    }

    const qs = new URLSearchParams(options as Record<string, string>)
    const url = `https://accounts.google.com/o/oauth2/v2/auth?${qs.toString()}`

    res.status(200).json({
      status: 'seccuss',
      url
    })
  })

  handleGoogleCallback = catchAsync(async (req, res, next) => {
    const { code, state } = req.body

    if (!code) return next(new AppError('كود المصادقة مفقود', 400))

    const googleOAuth = new GoogleOAuthProvider()

    await googleOAuth.getOAuthTokens(code)
    const googleUser = await googleOAuth.getUser()

    if (!googleUser.verified_email)
      return next(new AppError('البريد الإلكتروني غير موثق في Google', 403))

    let user = await this.userService.findOAuthUser([
      { email: googleUser.email },
      { providerId: googleUser.id, authProvider: OAuthProviders.GOOGLE }
    ])

    if (user) {
      if (!user.providerId && user.authProvider === OAuthProviders.GOOGLE) {
        user = await this.userService.updateUser(user, {
          providerId: googleUser.id,
          avatar: googleUser.picture
        })
      }
    } else {
      user = await this.authService.createUserViaOAuth({
        username: googleUser.name,
        email: googleUser.email,
        providerId: googleUser.id,
        avatar: googleUser.picture,
        authProvider: OAuthProviders.GOOGLE,
        isVerified: true
      })
    }

    this.createSendToken(user, 200, res)
  })

  getXAuthUrl = catchAsync(async (req, res, next) => {
    // const state = Buffer.from(
    //   JSON.stringify({
    //     provider: 'x',
    //     Timestamp: Date.now(),
    //     random: crypto.randomBytes(16).toString('hex')
    //   })
    // ).toString('base64')

    const code_verifier = crypto.randomBytes(32).toString('base64url')
    const code_challenge = crypto
      .createHash('sha256')
      .update(code_verifier)
      .digest('base64url')

    const stateWithVerifier = Buffer.from(
      JSON.stringify({
        provider: 'x',
        Timestamp: Date.now(),
        random: crypto.randomBytes(16).toString('hex'),
        code_verifier
      })
    ).toString('base64')

    const options = {
      redirect_uri: configController.xRedirectUri,
      client_id: configController.xClientId,
      response_type: 'code',
      scope: 'tweet.read users.read follows.read follows.write',
      state: stateWithVerifier,
      code_challenge,
      code_challenge_method: 'S256'
    }

    const qs = new URLSearchParams(options as Record<string, string>)
    const url = `https://x.com/i/oauth2/authorize?${qs.toString()}`

    res.status(200).json({
      status: 'seccuss',
      url
    })
  })

  handleXCallback = catchAsync(async (req, res, next) => {
    const { code, state } = req.body

    if (!code) return next(new AppError('كود المصادقة مفقود', 400))

    let stateData
    try {
      stateData = JSON.parse(Buffer.from(state, 'base64').toString())
    } catch (e) {
      return next(new AppError('State غير صالح', 400))
    }

    const codeVerifier = stateData.code_verifier
    if (!codeVerifier) return next(new AppError('Code verifier مفقود', 400))

    const xOAuth = new XOAuthProvider()

    await xOAuth.getOAuthTokens(code, codeVerifier)
    const xUser = await xOAuth.getUser()

    if (!xUser.username)
      return next(new AppError('اسم المستخدم غير موثق في X', 403))

    let user = await this.userService.findOAuthUser([
      { username: xUser.username },
      { providerId: xUser.id, authProvider: OAuthProviders.X }
    ])

    if (user) {
      if (!user.providerId && user.authProvider === OAuthProviders.X) {
        user = await this.userService.updateUser(user, {
          providerId: xUser.id,
          avatar: xUser.profile_image_url
        })
      }
    } else {
      user = await this.authService.createUserViaOAuth({
        username: xUser.username,
        providerId: xUser.id,
        avatar: xUser.profile_image_url,
        authProvider: OAuthProviders.X,
        isVerified: true
      })
    }

    this.createSendToken(user, 200, res)
  })

  linkGoogleAccount = catchAsync(async (req, res, next) => {
    const { code } = req.body
    const userId = req.user?.id

    if (!userId) return next(new AppError('رجاء سجل الدخول من جديد', 400))

    const googleOAuth = new GoogleOAuthProvider()

    await googleOAuth.getOAuthTokens(code)
    const googleUser = await googleOAuth.getUser()

    // verify if the provider id doesn't used from another user
    const existingUser = await this.userService.findUser({
      providerId: googleUser.id,
      authProvider: OAuthProviders.GOOGLE,
      id: Not(userId)
    })

    if (existingUser)
      return next(new AppError('حساب Google هذا مرتبط بمستخدم آخر', 400))

    const user = await this.userService.findUserAndUpdate(userId, {
      providerId: googleUser.id,
      avatar: googleUser.picture
    })

    new OkResponse(res, user).send()
  })

  linkXAccount = catchAsync(async (req, res, next) => {
    const { code, state } = req.body
    const userId = req.user?.id

    if (!userId) return next(new AppError('رجاء سجل الدخول من جديد', 400))

    const stateData = JSON.parse(Buffer.from(state, 'base64').toString())
    const codeVerifier = stateData.code_verifier

    const xOAuth = new XOAuthProvider()

    await xOAuth.getOAuthTokens(code, codeVerifier)
    const xUser = await xOAuth.getUser()

    // verify if the provider id doesn't used from another user
    const existingUser = await this.userService.findUser({
      providerId: xUser.id,
      authProvider: OAuthProviders.X,
      id: Not(userId)
    })

    if (existingUser)
      return next(new AppError('حساب Google هذا مرتبط بمستخدم آخر', 400))

    const user = await this.userService.findUserAndUpdate(userId, {
      providerId: xUser.id,
      avatar: xUser.profile_image_url
    })

    new OkResponse(res, user).send()
  })

  unlinkOAuthAccount = catchAsync(async (req, res, next) => {
    const { provider } = req.params
    const user = req.user

    if (!user) return next(new AppError('المستخدم غير موجود', 404))

    if ([!!user.password, !!user.providerId].filter(Boolean).length)
      return next(
        new AppError(
          'لا يمكنك فك ربط الحساب الوحيد. يجب أن يكون لديك طريقة أخرى لتسجيل الدخول',
          400
        )
      )

    if (!provider) return next(new AppError('نوع الحساب غير صالح', 400))

    const updatedUser = await this.userService.updateUser(user, {
      providerId: undefined
    })

    new OkResponse(res, updatedUser).send()
  })

  logout = (req: RequestHttp, res: Response) => {
    res.cookie('refreshToken', 'loggedout', {
      expires: new Date(Date.now() + 10 + 1000),
      httpOnly: true
    })

    new OkResponse(res, undefined, 'Logout is succeeded').send()
  }

  updateUsername = catchAsync(async (req, res, next) => {
    const user = req.user as UserResponseDto
    const { username } = req.body

    const existingUser = await this.userService.findPotentialUser({ username })

    if (existingUser) return next(new AppError('هذا الاسم موجود بالفعل', 400))

    const updatedUser = await this.userService.updateUser(user, { username })

    await this.createSendToken(updatedUser, 200, res)
  })

  sendUpdateEmailToken = catchAsync(async (req, res, next) => {
    const user = req.user as UserResponseDto
    const { email } = req.body

    const existingUser = await this.userService.findPotentialUser({ email })

    if (existingUser)
      return next(new AppError('هذا البريد الالكتروني موجود بالفعل', 400))

    res.locals.process = 'confirm-update-email'

    const userClone = {
      ...user,
      email
    }

    this.sendTokenViaEmail(req, res, userClone)
  })

  confirmUpdateEamil = catchAsync(async (req, res, next) => {
    const user = req.user as UserResponseDto
    const { email } = res.locals

    // update user's acount that email verifaction has succeeded
    const verifiedUser = await this.authService.updateAuth(user, {
      email
    })

    console.log('verifiedUser:', verifiedUser)

    // send cookies and response
    await this.createSendToken(verifiedUser, 201, res)
  })

  forgetPassword = catchAsync(async (req, res, next) => {
    try {
      // don't forget to not allow a user has OAuth provider to update password

      const user = await this.userService.findUserByEmailOrUsername(
        req.body.email
      )

      const newToken = await this.token.generatePasswordResetToken()

      await this.authService.updateAuth(user, {
        passwordResetToken: newToken.hashedResetToken,
        passwordResetExpires: newToken.passwordResetExpires
      })

      const resetURL = `${req.protocol}://${req.get('host')}/api/v4/users/resetPassword/${newToken.resetToken}`

      await new SendPasswordReset(emailController, user, resetURL).send()

      new AcceptedResponse(
        res,
        'The Token is sended. Please Check your email'
      ).send()
    } catch (error) {
      return next(
        new AppError(
          'Something happened during send token to email. Please retry again',
          500
        )
      )
    }
  })

  resetPassword = catchAsync(async (req, res, next) => {
    // don't forget to not allow a user has OAuth provider to update password

    const { password } = req.body

    const hashedToken = this.token.tokenHash(req.params.token)

    const user = await this.authService.findUserByResetToken(hashedToken)

    if (!user)
      return next(new AppError('الرمز المميز غير صالح أو انتهت صلاحيته', 400))

    const updatedUser = await this.authService.updatePassword(user, password)

    await this.createSendToken(updatedUser, 200, res)
  })

  updatePassword = catchAsync(async (req, res, next) => {
    const user = req.user as UserResponseDto
    const { newPassword } = req.body

    const updatedUser = await this.authService.updatePassword(user, newPassword)

    await this.createSendToken(updatedUser, 200, res)
  })

  verifyPassword = catchAsync(async (req, res, next) => {
    const id = req.user?.id
    const { currentPassword } = req.body

    const user = id
      ? await this.userService.findUserById({ id, addPassword: true })
      : null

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

    req.user = user
    next()
  })

  private async createSendToken(
    user: UserResponseDto,
    codeStatus: number,
    res: Response
  ) {
    const accessToken = this.token.signToken(user, false)
    const refreshToken = this.token.signToken(user, true)

    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: configController.nodeEnv === 'production',
      // sameSite: 'strict',
      maxAge: Number(configController.jwtAccessExpiration) * 60 * 1000
    })

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: configController.nodeEnv === 'production',
      // sameSite: 'strict',
      maxAge:
        Number(configController.jwtRefreshExpiration) * 24 * 60 * 60 * 1000
    })

    const updatedUser = await this.authService.updateAuth(user, {
      refreshToken
    })

    new ResponseWithToken(
      res,
      codeStatus,
      updatedUser,
      accessToken,
      refreshToken
    ).send()
  }

  private sendTokenViaEmail = async (
    req: RequestHttp,
    res: Response,
    user: UserResponseDto
  ) => {
    const token = this.token.signToken(user, false)
    const process = res.locals.process

    // const url = `${req.protocol}://${req.get('host')}/email-verification/${token}`
    let url = `${req.protocol}://localhost:3000/email-verification/${token}?process=${process}`

    if (process === 'confirm-signup')
      await new SendConfirmSignup(emailController, user, url).send()
    else if (process === 'confirm-update-email')
      await new SendConfirmUpdateEmail(emailController, user, url).send()

    new AcceptedResponse(
      res,
      { email: user.email },
      'Check your email to confirm your account'
    ).send()
  }

  private refreshAccessToken = async (user: UserResponseDto, res: Response) => {
    const accessToken = user && this.token.signToken(user, false)

    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: configController.nodeEnv === 'production',
      // sameSite: 'strict',
      maxAge: Number(configController.jwtAccessExpiration) * 60 * 1000
    })

    new OkResponse(res, user).send()
  }

  authProtect = catchAsync(async (req, res, next) => {
    let token

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1]
    } else if (req.cookies?.refreshToken) {
      token = req.cookies.refreshToken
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
