import { OAuthController } from './oauth.controller'
import { GoogleOAuthProvider } from './providers/GoogleOAuthProvider'
import { XOAuthProvider } from './providers/XOAuthProvider'

export const oAuthController = new OAuthController(
  new GoogleOAuthProvider(),
  new XOAuthProvider()
)
