import jwt, { JwtPayload } from 'jsonwebtoken'
import crypto from 'crypto'
import { UserResponseDto } from '../../dto/user-response.dto'
import { configController } from '../../../../config/instances'

export class Token {
  signToken(user: UserResponseDto) {
    const secret = configController.jwtAccessSecret
    const expiresIn = configController.jwtAccessExpiration
    const unit = 'm'
    const userJWT = { id: user.id, username: user.username, email: user.email }

    return jwt.sign(userJWT, secret, {
      expiresIn: `${expiresIn}${unit}`
    })
  }

  signRefreshToken(user: UserResponseDto) {
    const secret = configController.jwtRefreshSecret
    const expiresIn = configController.jwtRefreshExpiration
    const unit = 'd'

    return jwt.sign({ id: user.id }, secret, {
      expiresIn: `${expiresIn}${unit}`
    })
  }

  verifyToken = async (
    token: string,
    jwtSecret: string = configController.jwtRefreshSecret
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
