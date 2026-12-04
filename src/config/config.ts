import 'dotenv/config'

export class Config {
  private static instance: Config

  public readonly nodeEnv: string = process.env.NODE_ENV || 'production'
  public readonly clientUrl: string =
    process.env.CLIENT_URL || 'http://localhost:3000'
  public readonly port: string = process.env.PORT || '3000'
  public readonly jwtAccessSecret: string = process.env.JWT_ACCESS_SECRET || ''
  public readonly jwtAccessExpiration: number = parseInt(
    process.env.JWT_ACCESS_EXPIRATION || '15',
    10
  )
  public readonly jwtRefreshSecret: string =
    process.env.JWT_REFRESH_SECRET || ''
  public readonly jwtRefreshExpiration: number = parseInt(
    process.env.JWT_REFRESH_EXPIRATION || '90',
    10
  )

  public readonly jwtVerificationSecret: string =
    process.env.JWT_VERIFICATION_SECRET || ''
  public readonly jwtVerificationExpiration: number = parseInt(
    process.env.JWT_VERIFICATION_EXPIRATION || '10',
    10
  )

  public readonly jwtResetPasswordExpiration: number = parseInt(
    process.env.JWT_RESET_PASSWORD_EXPIRATION || '10',
    10
  )

  public readonly googleClientId: string = process.env.GOOGLE_CLIENT_ID || ''
  public readonly googleSecret: string = process.env.GOOGLE_CLIENT_SECRET || ''
  public readonly googleRedirectUri: string =
    process.env.GOOGLE_REDIRECT_URI || ''

  public readonly xClientId: string = process.env.X_CLIENT_ID || ''
  public readonly xSecret: string = process.env.X_CLIENT_SECRET || ''
  public readonly xRedirectUri: string = process.env.X_REDIRECT_URI || ''

  public readonly redisUrl: string = process.env.REDIS_URL || ''

  static getInstance(): Config {
    if (!this.instance) {
      this.instance = new Config()
    }

    return this.instance
  }
}
