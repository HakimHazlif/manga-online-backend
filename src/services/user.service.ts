import 'dotenv/config'
import AppDataSource from '../config/db'
import { CreateUserDto } from '../dtos/user/create-user.dto'
import { User } from '../entities/users.entity'
import { UserResponseDto } from '../dtos/user/user-response.dto'
import { UpdatedAuthDto, UpdateUserDto } from '../dtos/user/update-user.dto'
import { UserStatus } from '../types/user.types'
import AppError from '../utils/appError.class'
import { FindOptionsWhere, MoreThan } from 'typeorm'

export class UserService {
  private userRepository = AppDataSource.getRepository(User)

  async createUser(createUserDto: CreateUserDto): Promise<UserResponseDto> {
    const existingUser = await this.userRepository.findOne({
      where: [
        { email: createUserDto.email },
        { username: createUserDto.username }
      ]
    })

    // I was using MySql unique index for this handling, but now the TypeORM only returns table.IDX_444..., even when I tried to use custom index by decoration, so I had to create this method here
    if (existingUser) {
      if (createUserDto.username === existingUser.username) {
        throw new AppError(
          'اسم المستخدم مستعمل بالفعل. يرجى استعمال اسم آخر',
          400
        )
      } else
        throw new AppError(
          'البريد الالكتروني مستعمل بالفعل. يرجى استعمال بريد الكتروني آخر',
          400
        )
    }

    const user = this.userRepository.create(createUserDto)
    const savedUser = await this.userRepository.save(user)

    return new UserResponseDto(savedUser)
  }

  async findUserById({
    id,
    isSignup = false,
    addPassword = false
  }: {
    id: number
    isSignup?: boolean
    addPassword?: boolean
  }): Promise<UserResponseDto | null> {
    if (!id) return null

    const where: { id: number; status: UserStatus; isVerified?: boolean } = {
      id,
      status: UserStatus.active
    }

    if (!isSignup) where.isVerified = true
    const user = await this.findUserOrFail(where)

    return new UserResponseDto(user, addPassword)
  }

  async findUserByEmailOrUsername(
    emailOrUsername: string
  ): Promise<UserResponseDto> {
    const where: FindOptionsWhere<User>[] = [
      { email: emailOrUsername, status: UserStatus.active, isVerified: true },
      { username: emailOrUsername, status: UserStatus.active, isVerified: true }
      // user can input their email or username only in one field called email by defaul
    ]

    const user = await this.findUserOrFail(where)
    return new UserResponseDto(user)
  }

  async findUser(
    where: FindOptionsWhere<User> | FindOptionsWhere<User>[]
  ): Promise<UserResponseDto> {
    const user = await this.findUserOrFail(where)

    return new UserResponseDto(user)
  }

  async updateAuth(
    user: UserResponseDto,
    updatedAuthDto: UpdatedAuthDto
  ): Promise<UserResponseDto> {
    Object.assign(user, updatedAuthDto)
    const updatedUser = await this.userRepository.save(user)
    return new UserResponseDto(updatedUser)
  }

  async updateUser(
    user: UserResponseDto,
    updateUserDto: UpdateUserDto
  ): Promise<UserResponseDto> {
    for (let key in updateUserDto) {
      if (key === undefined) delete updateUserDto[key]
    }

    Object.assign(user, updateUserDto)
    const updatedUser = await this.userRepository.save(user)
    return new UserResponseDto(updatedUser)
  }

  private async findUserOrFail(
    where: FindOptionsWhere<User> | FindOptionsWhere<User>[]
  ): Promise<User> {
    const user = await this.userRepository.findOne({
      where
    })

    if (!user)
      throw new AppError('There is no account with this email or username', 404)

    return user
  }
}
