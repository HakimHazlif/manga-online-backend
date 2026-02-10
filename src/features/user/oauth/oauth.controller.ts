import crypto from 'crypto'
import catchAsync from '../../../utils/catchAsync'
import { configController } from '../../../config/instances'
import AppError from '../../../utils/error/AppError'
import { GoogleOAuthProvider } from './providers/GoogleOAuthProvider'
import { AuthController } from '../auth/auth.controller'
import { Not } from 'typeorm'
import { OkResponse } from '../../../utils/response/OkResponse'
import { XOAuthProvider } from './providers/XOAuthProvider'
import { OAuthProviders } from './enums/OAuthProviders.enum'
import { AuthService } from '../auth/auth.service'
import { UserService } from '../user.service'
import { Password } from '../auth/utils/Password'
import { Token } from '../auth/utils/Token'

export class OAuthController extends AuthController {
  constructor(
    protected readonly authService: AuthService,
    protected readonly userService: UserService,
    protected readonly passwordController: Password,
    protected readonly tokenController: Token,
    private readonly googleOAuth: GoogleOAuthProvider,
    private readonly xOAuth: XOAuthProvider
  ) {
    super(authService, userService, passwordController, tokenController)
  }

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
      data: url
    })
  })

  handleGoogleCallback = catchAsync(async (req, res, next) => {
    const { code, state } = req.body

    if (!code) return next(new AppError('كود المصادقة مفقود', 400))

    await this.googleOAuth.getOAuthTokens(code)
    const googleUser = await this.googleOAuth.getUser()

    if (!googleUser.verified_email)
      return next(new AppError('البريد الإلكتروني غير موثق في Google', 403))

    let user = await this.userService.findPotentialUser([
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
      data: url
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

    await this.xOAuth.getOAuthTokens(code, codeVerifier)
    const xUser = await this.xOAuth.getUser()

    if (!xUser.username)
      return next(new AppError('اسم المستخدم غير موثق في X', 403))

    let user = await this.userService.findPotentialUser([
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
      return next(new AppError('حساب X هذا مرتبط بمستخدم آخر', 400))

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
}
