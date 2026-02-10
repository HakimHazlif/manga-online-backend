import { passwordController, tokenController } from '../../../config/instances'
import { authService } from '../auth/auth.module'
import { userService } from '../user.module'
import { OAuthController } from './oauth.controller'
import { GoogleOAuthProvider } from './providers/GoogleOAuthProvider'
import { XOAuthProvider } from './providers/XOAuthProvider'

export const oAuthController = new OAuthController(
  authService,
  userService,
  passwordController,
  tokenController,
  new GoogleOAuthProvider(),
  new XOAuthProvider()
)
