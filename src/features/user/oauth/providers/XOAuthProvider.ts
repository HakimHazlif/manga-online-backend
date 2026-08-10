import axios from 'axios'
import { configController } from '../../../../config/instances'
import AppError from '../../../../utils/error/AppError'
import { OAuthProvider, OAuthTokens } from './OAuthProvider'
import { OAuthSecurityService } from '../OauthSecurity.service'

export class XOAuthProvider implements OAuthProvider {
  constructor(private readonly oauthSecurityService: OAuthSecurityService) {}

  public async getOAuthTokens(
    code: string,
    code_verifier: string
  ): Promise<OAuthTokens> {
    const basicAuth = this.oauthSecurityService.createBasicAuth(
      configController.xClientId,
      configController.xSecret
    )

    const values = {
      code,
      grant_type: 'authorization_code',
      client_id: configController.xClientId,
      redirect_uri: configController.xRedirectUri,
      code_verifier
    }

    try {
      const res = await axios.post(
        'https://api.x.com/2/oauth2/token',
        new URLSearchParams(values),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: `Basic ${basicAuth}`
          }
        }
      )

      return { accessToken: res.data.access_token }
    } catch (error) {
      console.error('Failed to fetch X OAuth Tokens')
      throw new AppError('فشل في الحصول على X tokens', 401)
    }
  }

  public async getUser({ accessToken }: OAuthTokens): Promise<any> {
    try {
      const res = await axios.get(`https://api.x.com/2/users/me`, {
        headers: {
          Authorization: `Bearer ${accessToken}`
        },
        params: {
          'user.fields':
            'id,name,username,verified,description,profile_image_url'
        }
      })

      return res.data.data
    } catch (error) {
      console.error('Failed to fetch X user')
      throw new AppError('فشل في الحصول على بيانات المستخدم من X', 401)
    }
  }
}
