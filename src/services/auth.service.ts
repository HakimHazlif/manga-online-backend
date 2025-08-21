import { FindOptionsWhere, MoreThan } from 'typeorm'
import { UserResponseDto } from '../dtos/user/user-response.dto'
import { UserService } from './user.service'
import { Password } from '../utils/password.class'
import { Users } from '../entities/users.entity'
import AppDataSource from '../config/db'
import { UserStatus } from '../types/user.types'

export class AuthService {
  private readonly userRepository = AppDataSource.getRepository(Users)
  private readonly userService = new UserService()
  private readonly password = new Password()

  async findUserByResetToken(token: string): Promise<UserResponseDto | null> {
    const where = {
      passwordResetToken: token,
      passwordResetExpires: MoreThan(new Date(Date.now() - 1000)),
      status: UserStatus.active,
      isVerified: true
    }

    const user = await this.userRepository.findOne({ where })

    if (!user) return null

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
    const where: FindOptionsWhere<Users>[] = [
      { email, status: UserStatus.active, isVerified: true },
      { username: email, status: UserStatus.active, isVerified: true }
      // user can input their email or username only in one field input called email by defaul
    ]

    const user = await this.userRepository.findOne({ where })

    if (!user) return null

    if (
      !user.password ||
      (user.password && !this.password.correctPassword(password, user.password))
    )
      return null

    return this.userService.updateUser(user, {
      updatedAt: user.updatedAt, // pervious date
      lastLogin: new Date(Date.now())
    })
  }
}
