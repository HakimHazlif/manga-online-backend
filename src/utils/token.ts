import jwt from 'jsonwebtoken'
import { UserType } from '../types/user.types'

export const signToken = (user: UserType, isRefresh: boolean) => {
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

export const verifyToken = (token: string): Promise<any> => {
  return new Promise((resolve, rejects) => {
    jwt.verify(
      token,
      process.env.JWT_REFRESH_SECRET as string,
      (err, decode) => {
        if (err) return rejects(err)
        resolve(decode)
      }
    )
  })
}
