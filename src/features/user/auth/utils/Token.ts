import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken'
import crypto from 'crypto'
import { configController } from '../../../../config/instances'
import { IUser } from '../../user.interface'

export class Token {
  sign(
    payload:
      | { id: string; family: string }
      | { id: string; username: string; email: string },
    secretKey: string,
    options: SignOptions
  ): string {
    return jwt.sign(payload, secretKey, options)
  }

  generateAccessToken(user: IUser): string {
    return this.sign(
      { id: user.id, username: user.username, email: user.email },
      configController.jwtAccessSecret,
      {
        expiresIn: configController.jwtAccessExpiration * 60
      }
    )
  }

  generateRefreshToken(user: IUser): { token: string; family: string } {
    const family = crypto.randomUUID()

    const token = this.sign(
      { id: user.id, family },
      configController.jwtRefreshSecret,
      {
        expiresIn: configController.jwtRefreshExpiration * 60 * 60 * 24
      }
    )

    return { token, family }
  }

  generateVerificationToken(user: IUser): string {
    return this.sign(
      { id: user.id, username: user.username, email: user.email },
      configController.jwtVerificationSecret,
      { expiresIn: configController.jwtVerificationExpiration * 60 }
    )
  }

  verify = async (
    token: string,
    jwtSecret: string = configController.jwtAccessSecret
  ): Promise<JwtPayload | null> => {
    try {
      return await new Promise((resolve, reject) => {
        jwt.verify(token, jwtSecret, (err, decoded) => {
          if (err) return reject(err)
          resolve(decoded as JwtPayload)
        })
      })
    } catch (err) {
      return null
    }
  }

  async generatePasswordResetToken(): Promise<{
    resetToken: string
    hashedResetToken: string
    passwordResetExpires: Date
  }> {
    const resetToken = crypto.randomBytes(32).toString('hex')

    const hashedResetToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex')

    const passwordResetExpires = new Date(
      Date.now() + configController.jwtResetPasswordExpiration * 60 * 1000
    )

    return { resetToken, hashedResetToken, passwordResetExpires }
  }

  static tokenHash(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex')
  }

  static compareTokens(rawToken: string, hashedToken: string): boolean {
    const tokenAfterHash = this.tokenHash(rawToken)

    return crypto.timingSafeEqual(
      Buffer.from(tokenAfterHash, 'hex'),
      Buffer.from(hashedToken, 'hex')
    )
  }

  static decode(token: string): string | JwtPayload | null {
    return jwt.decode(token)
  }
}
