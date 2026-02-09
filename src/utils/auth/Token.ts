import jwt, { JwtPayload } from 'jsonwebtoken'
import crypto from 'crypto'
import { UserResponseDto } from '../../features/user/dto/user-response.dto'
import { configController } from '../../config/instances'

export class Token {
  signToken(user: UserResponseDto, isRefresh: boolean) {
    const secret = isRefresh
      ? (configController.jwtRefreshSecret as string)
      : (configController.jwtAccessSecret as string)

    const expiresIn = isRefresh
      ? configController.jwtRefreshExpiration
      : configController.jwtAccessExpiration

    const unit = isRefresh ? 'd' : 'm'

    const userJWT = isRefresh
      ? { id: user.id }
      : { id: user.id, username: user.username, email: user.email }

    return jwt.sign(userJWT, secret, {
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
