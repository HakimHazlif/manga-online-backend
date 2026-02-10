import { passwordController, tokenController } from '../../../config/instances'
import ormModule from '../../../config/ormModule'
import { authService } from '../auth/auth.module'
import { userService } from '../user.module'
import { OAuthController } from './oauth.controller'
import { OAuthService } from './OAuth.service'
import { OAuthSecurityService } from './oauthSecurity.service'
import { GoogleOAuthProvider } from './providers/GoogleOAuthProvider'
import { XOAuthProvider } from './providers/XOAuthProvider'

const oauthSecurity = new OAuthSecurityService()

const { service: oAuthService, controller: oAuthController } =
  ormModule.createModule('User', OAuthService, OAuthController, {
    injectIntoController: [
      oauthSecurity,
      new GoogleOAuthProvider(),
      new XOAuthProvider(oauthSecurity),
      authService,
      userService,
      passwordController,
      tokenController
    ]
  })

export { oAuthService, oAuthController }
