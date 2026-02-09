import axios, { AxiosResponse } from 'axios'
import { configController } from '../../../../config/instances'
import AppError from '../../../../utils/error/AppError'
import { OAuthProvider } from './OAuthProvider'

export class GoogleOAuthProvider implements OAuthProvider {
  accessToken: string | null = null
  idToken: string | null = null

  public async getOAuthTokens(code: string) {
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
      this.accessToken = res.data.access_token
      this.idToken = res.data.id_token
      return
    } catch (error) {
      console.error('Failed to fetch Google OAuth Tokens')
      throw new AppError('فشل في الحصول على Google tokens', 401)
    }
  }

  public async getUser() {
    if (!this.accessToken && !this.idToken)
      throw new AppError('يجب جلب tokens أولا', 401)

    try {
      const res = await axios.get(
        `https://www.googleapis.com/oauth2/v1/userinfo?alt=json&access_token=${this.accessToken}`,
        {
          headers: {
            Authorization: `Bearer ${this.idToken}`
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
