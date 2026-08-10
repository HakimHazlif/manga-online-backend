import { userComposer } from '../user.module'
import { OAuthSecurityService } from './OauthSecurity.service'
import { GoogleOAuthProvider } from './providers/GoogleOAuthProvider'
import { XOAuthProvider } from './providers/XOAuthProvider'

const oauthSecurity = new OAuthSecurityService()

export const { oauthService, oauthController } = userComposer.createOAuthModule(
  [new GoogleOAuthProvider(), new XOAuthProvider(oauthSecurity)]
)
