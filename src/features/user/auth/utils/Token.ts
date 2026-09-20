import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken'
import crypto from 'crypto'
import { UserResponseDto } from '../../dto/user-response.dto'
import { configController } from '../../../../config/instances'
import type { StringValue } from 'ms'

export class Token {
  sign(
    payload: { id: string } | { id: string; username: string; email: string },
    secretKey: string,
    options: SignOptions
  ) {
    return jwt.sign(payload, secretKey, options)
  }

  generateAccessToken(user: UserResponseDto) {
    return this.sign(
      { id: user.id, username: user.username, email: user.email },
      configController.jwtAccessSecret,
      {
        expiresIn: configController.jwtAccessExpiration * 60
      }
    )
  }

  generateRefreshToken(user: UserResponseDto) {
    return this.sign({ id: user.id }, configController.jwtRefreshSecret, {
      expiresIn: configController.jwtRefreshExpiration * 60 * 60 * 24
    })
  }

  generateVerificationToken(user: UserResponseDto) {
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

  tokenHash(token: string) {
    return crypto.createHash('sha256').update(token).digest('hex')
  }
}
