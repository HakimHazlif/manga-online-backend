import { IRating } from '../../features/rating/rating.interface'
import { RatingService } from '../../features/rating/rating.service'
import { AuthController } from '../../features/user/auth/auth.controller'
import { AuthService } from '../../features/user/auth/auth.service'
import { Password } from '../../features/user/auth/utils/Password'
import { Token } from '../../features/user/auth/utils/Token'
import { OAuthController } from '../../features/user/oauth/oauth.controller'
import { OAuthService } from '../../features/user/oauth/OAuth.service'
import { OAuthSecurityService } from '../../features/user/oauth/OauthSecurity.service'
import { GoogleOAuthProvider } from '../../features/user/oauth/providers/GoogleOAuthProvider'
import { XOAuthProvider } from '../../features/user/oauth/providers/XOAuthProvider'
import { UserController } from '../../features/user/user.controller'
import { IUser } from '../../features/user/user.interface'
import { UserService } from '../../features/user/user.service'
import { IBaseRepository } from '../ports/BaseRepository'

export interface IUserComposer {
  getUserModule(): {
    userRepository: IBaseRepository<IUser>
    userService: UserService
    userController: UserController
  }

  getAuthModule(): {
    authService: AuthService
    authController: AuthController
  }

  createOAuthModule(oauthProviders: [GoogleOAuthProvider, XOAuthProvider]): {
    oauthService: OAuthService
    oauthController: OAuthController
  }
}

export class UserComposer implements IUserComposer {
  private userService: UserService
  private ratingService: RatingService
  private userController: UserController
  private authService: AuthService
  private authController: AuthController

  constructor(
    private readonly userRepository: IBaseRepository<IUser>,
    private readonly password: Password,
    private readonly token: Token,
    private readonly ratingRepository: IBaseRepository<IRating>
  ) {
    this.userService = new UserService(this.userRepository, this.password)
    this.userController = new UserController(this.userService)
    this.ratingService = new RatingService(this.ratingRepository)

    this.authService = new AuthService(this.userRepository, this.password)
    this.authController = new AuthController(
      this.authService,
      this.userService,
      this.password,
      this.token,
      this.ratingService
    )
  }

  public getUserModule(): {
    userRepository: IBaseRepository<IUser>
    userService: UserService
    userController: UserController
  } {
    return {
      userRepository: this.userRepository,
      userService: this.userService,
      userController: this.userController
    }
  }

  public getAuthModule(): {
    authService: AuthService
    authController: AuthController
  } {
    return {
      authService: this.authService,
      authController: this.authController
    }
  }

  public createOAuthModule(
    oauthProviders: [GoogleOAuthProvider, XOAuthProvider],
    oauthSecurity: OAuthSecurityService = new OAuthSecurityService()
  ): { oauthService: OAuthService; oauthController: OAuthController } {
    const oauthService = new OAuthService(this.userRepository)
    const oauthController = new OAuthController(
      oauthService,
      oauthSecurity,
      this.authService,
      this.userService,
      this.ratingService,
      this.password,
      this.token,
      ...oauthProviders
    )

    return { oauthService, oauthController }
  }
}
