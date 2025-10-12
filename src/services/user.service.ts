import 'dotenv/config'
import AppDataSource from '../config/db'
import { CreateUserDto } from '../dtos/user/create-user.dto'
import { User } from '../entities/users.entity'
import { UserResponseDto } from '../dtos/user/user-response.dto'
import { UpdateUserDto } from '../dtos/user/update-user.dto'
import { UserStatus } from '../types/user.enum'
import AppError from '../utils/appError.class'
import { FindOptionsWhere, MoreThan } from 'typeorm'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import { Filter } from '../utils/filter.class'
import { FindUserParams } from '../dtos/user/find-user.params'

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

  async findAll(
    userFilters: FindUserParams,
    pagination: PaginationParams,
    sortation: SortationParams,
    userId: number
    // byAdmin: boolean = fasle
  ): Promise<[User[], number]> {
    const query = this.userRepository
      .createQueryBuilder('users')
      .select([
        'users.id',
        'users.username',
        'users.email',
        'users.avatar',
        'users.roleId',
        'users.status',
        'users.isVerified',
        'users.createdAt',
        'users.updatedAt',
        'users.lastLogin'
      ])
      .where('users.id != :userId', { userId })
    // if (!byAdmin)
    //   query.where('users.status = :status AND users.isVerified = :isVerified', {
    //     status: UserStatus.active,
    //     isVerified: 1
    //   })
    // else
    //   query.where('users.isVerified IN (...:isVerified)', {
    //     isVerified: [0, 1]
    //   })

    // addWhere for each filter
    if (userFilters) {
      const filterCluase = new Filter('users', userFilters).giveWhereClause()
      filterCluase.forEach((flt) => query.andWhere(flt.where, flt.value))
    }
    // orderBy
    if (sortation)
      query.orderBy(`users.${sortation.sortBy}`, sortation.sortOrder)
    // pagination
    if (pagination) query.skip(pagination.offset).take(pagination.limit)

    return await query.getManyAndCount()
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

  async findOAuthUser(
    where: FindOptionsWhere<User> | FindOptionsWhere<User>[]
  ): Promise<UserResponseDto | null> {
    const user = await this.userRepository.findOne({ where })

    if (!user) return null

    return new UserResponseDto(user)
  }

  async findUser(
    where: FindOptionsWhere<User> | FindOptionsWhere<User>[]
  ): Promise<UserResponseDto> {
    const user = await this.findUserOrFail(where)

    return new UserResponseDto(user)
  }

  async findPotentialUser(
    where: FindOptionsWhere<User> | FindOptionsWhere<User>[]
  ): Promise<UserResponseDto | null> {
    const user = await this.userRepository.findOne({
      where
    })

    if (!user) return null

    return new UserResponseDto(user)
  }

  async findUserAndUpdate(
    id: number,
    updateUserDto: UpdateUserDto
  ): Promise<UserResponseDto> {
    const user = await this.findUser({ id })

    return this.updateUser(user, updateUserDto)
  }

  async updateUser(
    user: UserResponseDto,
    updateUserDto: UpdateUserDto
  ): Promise<UserResponseDto> {
    for (let key in updateUserDto) {
      if (updateUserDto[key as keyof UpdateUserDto] === undefined)
        delete updateUserDto[key as keyof UpdateUserDto]
    }

    Object.assign(user, updateUserDto)
    const updatedUser = await this.userRepository.save(user)

    return new UserResponseDto(updatedUser)
  }

  async deleteUser(user: UserResponseDto): Promise<void> {
    const deleteMe = Object.assign(user, { status: UserStatus.unactive })
    await this.userRepository.save(deleteMe)
  }

  async deleteUserFromDatabase(id: number): Promise<void> {
    await this.userRepository.delete(id)
  }

  private async findUserOrFail(
    where: FindOptionsWhere<User> | FindOptionsWhere<User>[]
  ): Promise<User> {
    const user = await this.userRepository.findOne({
      where
    })

    if (!user) throw new AppError('Cannot find this account', 404)

    return user
  }
}
