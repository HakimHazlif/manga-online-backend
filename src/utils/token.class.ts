import jwt, { JwtPayload } from 'jsonwebtoken'
import crypto from 'crypto'
import { UserResponseDto } from '../dtos/user/user-response.dto'
import { configController } from '../config/instances'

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

  verifyToken = (
    token: string,
    jwtSecret: string = configController.jwtRefreshSecret
  ): Promise<JwtPayload | undefined | string> => {
    return new Promise((resolve, rejects) => {
      jwt.verify(token, jwtSecret, (err, decode) => {
        if (err) return rejects(err)
        resolve(decode)
      })
    })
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

    const passwordResetExpires = new Date(Date.now() + 10 * 60 * 1000)

    return { resetToken, hashedResetToken, passwordResetExpires }
  }

  tokenHash(token: string) {
    return crypto.createHash('sha256').update(token).digest('hex')
  }
}
