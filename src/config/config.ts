import 'dotenv/config'

export class Config {
  private static instance: Config

  public readonly nodeEnv: string
  public readonly port: string

  public readonly jwtAccessSecret: string
  public readonly jwtAccessExpiration: number
  public readonly jwtRefreshSecret: string
  public readonly jwtRefreshExpiration: number

  private constructor() {
    this.nodeEnv = process.env.NODE_ENV || ''
    this.port = process.env.PORT || ''

    this.jwtAccessSecret = process.env.JWT_ACCESS_SECRET || ''
    this.jwtAccessExpiration = parseInt(
      process.env.JWT_ACCESS_EXPIRATION || '15',
      10
    )
    this.jwtRefreshSecret = process.env.JWT_REFRESH_SECRET || ''
    this.jwtRefreshExpiration = parseInt(
      process.env.JWT_REFRESH_EXPIRATION || '90',
      10
    )
  }

  static getInstance(): Config {
    if (!this.instance) {
      this.instance = new Config()
    }

    return this.instance
  }
}
