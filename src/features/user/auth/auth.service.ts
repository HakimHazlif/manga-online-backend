import { UserResponseDto } from '../dto/user-response.dto'
import { Password } from '../../../utils/auth/Password'
import AppError from '../../../utils/error/AppError'
import { CreateUserViaOAuthDto } from '../dto/create-user.dto'
import { UpdateAuthDto } from '../dto/update-auth.dto'
import {
  throwUnverifiedUserError,
  throwInactiveUserError
} from '../../../utils/error/errors.helper'
import {
  IBaseRepository,
  RepositoryConfig
} from '../../../core/ports/BaseRepository'
import { IUser } from '../user.interface'
import { Op } from '../../../core/constants/Operators'

export class AuthService {
  // private readonly userRepository = ormModule
  //   .getDataSource()
  //   .getRepository(User)

  constructor(
    private readonly userRepository: IBaseRepository<IUser, RepositoryConfig>,
    private readonly password: Password
  ) {}

  async createUserViaOAuth(
    createUserDto: CreateUserViaOAuthDto
  ): Promise<UserResponseDto> {
    const user = this.userRepository.create(createUserDto)

    const savedUser = (await this.userRepository.save(user)) as unknown as IUser

    return new UserResponseDto(savedUser)
  }

  async findUserByResetToken(token: string): Promise<UserResponseDto | null> {
    const where = {
      passwordResetToken: token,
      passwordResetExpires: Op.greatThan(new Date(Date.now() - 1000))
    }

    const user = await this.userRepository.findOne({ where })

    if (!user) return null

    throwInactiveUserError(user)
    throwUnverifiedUserError(user)

    return new UserResponseDto(user)
  }

  async updatePassword(
    user: UserResponseDto,
    newPassword: string
  ): Promise<UserResponseDto> {
    const hashedPassword = await this.password.hashPassword(newPassword)

    Object.assign(user, {
      password: hashedPassword,
      passwordResetToken: null,
      passwordResetExpires: null,
      passwordChangedAt: new Date(Date.now() - 1000)
    })
    const updatedUser = await this.userRepository.save(user)
    return new UserResponseDto(updatedUser)
  }

  async validateLogin(
    // Auth class
    email: string,
    password: string
  ): Promise<UserResponseDto | null> {
    const where: RepositoryConfig['whereOptions'][] = [
      { email },
      { username: email }
      // user can input their email or username only in one field input called email by defaul
    ]

    const user = await this.userRepository.findOne({ where })

    if (!user || !user.password) return null

    if (!user) throw new AppError('لم يتم العثور على هذا الحساب', 404)
    throwInactiveUserError(user)
    throwUnverifiedUserError(user)

    const isPasswordCorrect = await this.password.correctPassword(
      password,
      user.password
    )

    if (!isPasswordCorrect) return null

    return await this.updateAuth(new UserResponseDto(user), {
      updatedAt: user.updatedAt, // pervious date
      lastLogin: new Date(Date.now())
    })
  }

  async updateAuth(
    user: UserResponseDto,
    updatedAuthDto: UpdateAuthDto
  ): Promise<UserResponseDto> {
    Object.assign(user, updatedAuthDto)
    const updatedUser = await this.userRepository.save(user)
    return new UserResponseDto(updatedUser)
  }

  async verifyRefreshToken(
    userId: number,
    refreshToken: string
  ): Promise<UserResponseDto> {
    const user = await this.userRepository.findOneBy({ id: userId })

    if (!user) throw new AppError('مستخدم غير موجود', 401)

    if (!user.refreshToken || user.refreshToken !== refreshToken)
      throw new AppError('يرجى إعادة تسجيل الدخول مجددا', 403)

    return new UserResponseDto(user)
  }
}
