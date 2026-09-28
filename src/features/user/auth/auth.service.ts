import { Password } from './utils/Password'
import AppError from '../../../utils/error/AppError'
import { UpdateAuthDto } from '../dto/update-auth.dto'
import {
  throwUnverifiedUserError,
  throwInactiveUserError
} from '../../../utils/error/errors.helper'
import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { IUser } from '../user.interface'
import { Op } from '../../../core/constants/Operators'
import {
  FindOptions,
  WhereCondition
} from '../../../core/ports/RepositoryOptions'
import { safeUserSelector } from '../../../adapters/prisma/selectors/user.selector'
import {
  buildFailedAttemptUpdate,
  isLockedOut,
  lockoutMinutesRemaining
} from '../../../utils/lockout'
import { buildFindUserById } from './auth.controller'

export class AuthService {
  constructor(
    private readonly userRepository: IBaseRepository<IUser>,
    private readonly password: Password
  ) {}

  async findUserByResetToken(token: string): Promise<IUser | null> {
    const where = {
      passwordResetToken: token,
      passwordResetExpires: Op.greatThan(new Date(Date.now() - 1000))
    }

    const user = await this.userRepository.findOne({
      where,
      select: safeUserSelector,
      relations: { role: true }
    })

    if (!user) return null

    throwInactiveUserError(user)
    throwUnverifiedUserError(user)

    return user
  }

  async updatePassword(user: IUser, newPassword: string): Promise<IUser> {
    const hashedPassword = await this.password.hashPassword(newPassword)

    const updatedUser = await this.userRepository.findOneAndUpdate({
      findOptions: { where: { id: user.id }, relations: { role: true } },
      data: {
        password: hashedPassword,
        passwordResetToken: null,
        passwordResetExpires: null,
        refreshToken: null, // Invalidate any active refresh token so all sessions are logged out
        passwordChangedAt: new Date(Date.now() - 1000)
      }
    })

    if (!updatedUser) throw new AppError('فشل العثور على المستخدم', 404)

    return updatedUser
  }

  async validateLogin(
    // Auth class
    email: string,
    password: string
  ): Promise<IUser | null> {
    const where: WhereCondition<IUser>[] = [
      { email },
      { username: email }
      // user can input their email or username only in one field input called email by defaul
    ]

    const user = await this.userRepository.findOne({
      where,
      select: {
        ...safeUserSelector,
        password: true,
        loginAttempts: true,
        lockedUntil: true
      },
      relations: { role: true }
    })

    if (!user || !user.password)
      throw new AppError('لم يتم العثور على هذا الحساب', 404)

    if (isLockedOut(user)) {
      const minutes = lockoutMinutesRemaining(user)

      throw new AppError(
        `تم حظر الحساب مؤقتًا. يرجى المحاولة مرة أخرى بعد ${minutes} ${minutes > 10 ? 'دقيقة' : 'دقائق'}.`,
        429
      )
    }

    throwInactiveUserError(user)
    throwUnverifiedUserError(user)

    const isPasswordCorrect = await this.password.correctPassword(
      password,
      user.password
    )

    if (!isPasswordCorrect) {
      const failedAttempt = buildFailedAttemptUpdate(user.loginAttempts)
      await this.updateAuth({
        where: { id: user.id },
        relations: { role: true },
        update: failedAttempt
      })

      if (failedAttempt.lockedUntil) {
        console.log('expected status: 429')
        throw new AppError(
          'عدد المحاولات الخاطئة كبير جدًا. تم حظر الحساب لمدة 15 دقيقة.',
          429
        )
      }

      return null
    }

    const prevUpdatedAt = user.updatedAt
    return await this.updateAuth({
      ...buildFindUserById(user),
      update: {
        updatedAt: prevUpdatedAt, // pervious date
        lastLogin: new Date(Date.now()),
        loginAttempts: 0,
        lockedUntil: null
      }
    })
  }

  async updateAuth(
    options: FindOptions<IUser> & { update: UpdateAuthDto }
  ): Promise<IUser> {
    const { update, ...findOptions } = options
    const updatedUser = await this.userRepository.findOneAndUpdate({
      findOptions,
      data: update
    })

    if (!updatedUser) throw new AppError('فشل العثور على المستخدم', 404)

    return updatedUser
  }

  async clearRefreshTokensFromDB(userId: string) {
    await this.updateAuth({
      where: { id: userId },
      update: {
        refreshToken: null,
        refreshTokenFamily: null,
        refreshTokenIssuedAt: null
      }
    })
  }

  async verifyRefreshToken(
    userId: number,
    hashedrefreshToken: string
  ): Promise<IUser> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { role: true }
    })

    if (!user) throw new AppError('مستخدم غير موجود', 401)

    if (!user.refreshToken || user.refreshToken !== hashedrefreshToken)
      throw new AppError('يرجى إعادة تسجيل الدخول مجددا', 403)

    return user
  }
}
