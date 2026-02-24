import axios from 'axios'
import { configController } from '../../../../config/instances'
import AppError from '../../../../utils/error/AppError'
import { OAuthProvider, OAuthTokens } from './oAuthProvider'

export class GoogleOAuthProvider implements OAuthProvider {
  public async getOAuthTokens(code: string): Promise<OAuthTokens> {
    const values = {
      code,
      client_id: configController.googleClientId,
      client_secret: configController.googleSecret,
      redirect_uri: configController.googleRedirectUri,
      grant_type: 'authorization_code'
    }

    try {
      const res = await axios.post(
        'https://oauth2.googleapis.com/token',
        new URLSearchParams(values),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          }
        }
      )

      return {
        accessToken: res.data.access_token,
        idToken: res.data.id_token
      }
    } catch (error) {
      console.error('Failed to fetch Google OAuth Tokens')
      throw new AppError('فشل في الحصول على Google tokens', 401)
    }
  }

  public async getUser({ accessToken, idToken }: OAuthTokens): Promise<any> {
    try {
      const res = await axios.get(
        `https://www.googleapis.com/oauth2/v1/userinfo?alt=json&access_token=${accessToken}`,
        {
          headers: {
            Authorization: `Bearer ${idToken}`
          }
        }
      )

      return res.data
    } catch (error) {
      console.error('Failed to fetch Google user')
      throw new AppError('فشل في الحصول على بيانات المستخدم من Google', 401)
    }
  }
}
