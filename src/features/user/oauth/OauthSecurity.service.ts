import { OAuthStateService } from './oauthState.service'
import { PKCEService } from './PKCE.service'

export class OAuthSecurityService {
  createState(): OAuthStateService {
    return new OAuthStateService()
  }

  createPKCE(): PKCEService {
    return new PKCEService()
  }

  createBasicAuth(clientId: string, clientSecret: string): string {
    return Buffer.from(`${clientId}:${clientSecret}`).toString('base64')
  }
}
