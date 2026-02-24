import { userComposer } from '../user.module'
import { OAuthSecurityService } from './oauthSecurity.service'
import { GoogleOAuthProvider } from './providers/googleOAuthProvider'
import { XOAuthProvider } from './providers/xOAuthProvider'

const oauthSecurity = new OAuthSecurityService()

export const { oauthService, oauthController } = userComposer.createOAuthModule(
  [new GoogleOAuthProvider(), new XOAuthProvider(oauthSecurity)]
)
