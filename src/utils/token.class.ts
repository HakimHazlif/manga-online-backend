import jwt, { JwtPayload } from 'jsonwebtoken'
import crypto from 'crypto'
import { UserResponseDto } from '../dtos/user/user-response.dto'

export class Token {
  signToken(user: UserResponseDto, isRefresh: boolean) {
    const secret = isRefresh
      ? (process.env.JWT_REFRESH_SECRET as string)
      : (process.env.JWT_ACCESS_SECRET as string)

    const expiresIn = isRefresh
      ? parseInt(process.env.JWT_REFRESH_EXPIRATION || '90', 10)
      : parseInt(process.env.JWT_ACCESS_EXPIRATION || '15', 10)

    const unit = isRefresh ? 'd' : 'm'

    return jwt.sign(
      { id: user.id, username: user.username, email: user.email },
      secret,
      {
        expiresIn: `${expiresIn}${unit}`
      }
    )
  }

  verifyToken = (
    token: string,
    jwtSecret: string = String(process.env.JWT_REFRESH_SECRET)
  ): Promise<JwtPayload | undefined | string> => {
    return new Promise((resolve, rejects) => {
      jwt.verify(
        token,
        jwtSecret,
        // process.env.JWT_REFRESH_SECRET as string,
        (err, decode) => {
          if (err) return rejects(err)
          resolve(decode)
        }
      )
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
