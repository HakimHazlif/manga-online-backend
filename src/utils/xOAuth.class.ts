import axios from 'axios'
import { configController } from '../config/instances'
import { OAuthProvider } from '../types/oauth'
import AppError from './appError.class'

export class XOAuthProvider implements OAuthProvider {
  private accessToken: string | null = null
  private idToken: string | null = null

  public async getOAuthTokens(code: string, code_verifier: string) {
    const basicAuth = Buffer.from(
      `${configController.xClientId}:${configController.xSecret}`
    ).toString('base64')

    const values = {
      code,
      grand_type: 'authorization_code',
      client_id: configController.xClientId,
      redirect_uri: configController.xSecret,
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
      this.accessToken = res.data.access_token
      return
    } catch (error) {
      console.error('Failed to fetch X OAuth Tokens')
      throw new AppError('فشل في الحصول على X tokens', 401)
    }
  }

  public async getUser() {
    if (!this.accessToken) throw new AppError('يجب جلب tokens أولا', 401)

    try {
      const res = await axios.get(`https://api.x.com/2/users/me`, {
        headers: {
          Authorization: `Bearer ${this.accessToken}`
        },
        params: {
          'user.fields':
            'id,name,username,verified,description,profile_image_url'
        }
      })

      return res.data
    } catch (error) {
      console.error('Failed to fetch X user')
      throw new AppError('فشل في الحصول على بيانات المستخدم من X', 401)
    }
  }
}
