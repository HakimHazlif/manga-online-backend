import catchAsync from '../../../utils/catchAsync'
import AppError from '../../../utils/error/AppError'
import { AuthService } from '../auth/auth.service'
import { UserService } from '../user.service'
import { OAuthSecurityService } from './OauthSecurity.service'
import { OAuthService } from './OAuth.service'
import { configController } from '../../../config/instances'
import { AuthController } from '../auth/auth.controller'
import { OAuthProviders } from './enums/OAuthProviders.enum'
import { GoogleOAuthProvider } from './providers/GoogleOAuthProvider'
import { XOAuthProvider } from './providers/XOAuthProvider'
import { Password } from '../auth/utils/Password'
import { Token } from '../auth/utils/Token'
import { Op } from '../../../core/constants/Operators'
import { OkResponse } from '../../../utils/response/OkResponse'
import { IUser } from '../user.interface'
import { UserResponseDto } from '../dto/user-response.dto'
import { RatingService } from '../../rating/rating.service'

export class OAuthController extends AuthController {
  constructor(
    private readonly oAuthService: OAuthService,
    private readonly oauthSecurityService: OAuthSecurityService,
    protected readonly authService: AuthService,
    protected readonly userService: UserService,
    protected readonly ratingService: RatingService,
    protected readonly passwordController: Password,
    protected readonly tokenController: Token,
    private readonly googleOAuth: GoogleOAuthProvider,
    private readonly xOAuth: XOAuthProvider
  ) {
    super(
      authService,
      userService,
      passwordController,
      tokenController,
      ratingService
    )
  }

  private async generateUser(oauthUser: {
    username: string
    email?: string
    providerId: string
    avatar: string
    authProvider: OAuthProviders
  }): Promise<IUser> {
    return await this.oAuthService.createUser({
      ...oauthUser,
      isVerified: true
    })
  }

  getGoogleAuthUrl = catchAsync(async (req, res, next) => {
    const state = this.oauthSecurityService.createState().generate('google')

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

    const { accessToken, idToken } = await this.googleOAuth.getOAuthTokens(code)
    const googleUser = await this.googleOAuth.getUser({ accessToken, idToken })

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
      user = await this.generateUser({
        username: googleUser.name,
        email: googleUser.email,
        providerId: googleUser.id,
        avatar: googleUser.picture,
        authProvider: OAuthProviders.GOOGLE
      })
    }

    // I want e2e enviroment to trigger this query
    // only the side effect of this query in unit test must be preveted
    if (process.env.NODE_ENV !== 'test')
      await this.ratingService.mergeRating({
        ipAddress: req.ipAddress,
        userId: user.id
      })

    this.startSession(user, 200, res)
  })

  getXAuthUrl = catchAsync(async (req, res, next) => {
    const { verifier: code_verifier, challenge: code_challenge } =
      this.oauthSecurityService.createPKCE().generatePair()

    const stateWithVerifier = this.oauthSecurityService
      .createState()
      .generate('x', code_verifier)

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
      stateData = this.oauthSecurityService.createState().parse(state)
    } catch (e) {
      return next(new AppError('State غير صالح', 400))
    }

    const codeVerifier = stateData.code_verifier
    if (!codeVerifier) return next(new AppError('Code verifier مفقود', 400))

    const tokens = await this.xOAuth.getOAuthTokens(code, codeVerifier)
    const xUser = await this.xOAuth.getUser(tokens)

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
      user = await this.generateUser({
        username: xUser.username,
        providerId: xUser.id,
        avatar: xUser.profile_image_url,
        authProvider: OAuthProviders.X
      })
    }

    // I want e2e enviroment to trigger this query
    // only the side effect of this query in unit test must be preveted
    if (process.env.NODE_ENV !== 'test')
      await this.ratingService.mergeRating({
        ipAddress: req.ipAddress,
        userId: user.id
      })

    this.startSession(user, 200, res)
  })

  linkGoogleAccount = catchAsync(async (req, res, next) => {
    const { code } = req.body
    const userId = req.user?.id

    if (!userId) return next(new AppError('رجاء سجل الدخول من جديد', 400))

    const tokens = await this.googleOAuth.getOAuthTokens(code)
    const googleUser = await this.googleOAuth.getUser(tokens)

    // verify if the provider id doesn't used from another user
    const existingUser = await this.userService.findUser({
      where: {
        providerId: googleUser.id as string,
        authProvider: OAuthProviders.GOOGLE,
        id: Op.not(userId)
      }
    })

    if (existingUser)
      return next(new AppError('حساب Google هذا مرتبط بمستخدم آخر', 400))

    const user = await this.userService.findUserAndUpdate(userId, {
      providerId: googleUser.id,
      avatar: googleUser.picture
    })

    new OkResponse(res, new UserResponseDto(user)).send()
  })

  linkXAccount = catchAsync(async (req, res, next) => {
    const { code, state } = req.body
    const userId = req.user?.id

    if (!userId) return next(new AppError('رجاء سجل الدخول من جديد', 400))

    const stateData = this.oauthSecurityService.createState().parse(state)
    const codeVerifier = stateData.code_verifier

    const token = await this.xOAuth.getOAuthTokens(code, codeVerifier)
    const xUser = await this.xOAuth.getUser(token)

    // verify if the provider id doesn't used from another user
    const existingUser = await this.userService.findUser({
      where: {
        providerId: xUser.id,
        authProvider: OAuthProviders.X,
        id: Op.not(userId)
      }
    })

    if (existingUser)
      return next(new AppError('حساب X هذا مرتبط بمستخدم آخر', 400))

    const user = await this.userService.findUserAndUpdate(userId, {
      providerId: xUser.id,
      avatar: xUser.profile_image_url
    })

    new OkResponse(res, new UserResponseDto(user)).send()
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

    new OkResponse(res, new UserResponseDto(updatedUser)).send()
  })
}
