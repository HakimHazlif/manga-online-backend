import 'dotenv/config'
import { CreateUserDto } from './dto/create-user.dto'
import { UserResponseDto } from './dto/user-response.dto'
import { UpdateUserDto } from './dto/update-user.dto'
import AppError from '../../utils/error/AppError'
import { PaginationParams } from '../../common/pagination.params'
import { SortationParams } from '../../common/sortation.params'
import { Filter } from '../../utils/filter.class'
import { FindUserParams } from './dto/find-user.params'
import {
  throwInactiveUserError,
  throwUnverifiedUserError
} from '../../utils/error/errors.helper'
import { IUser } from './user.interface'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { UserStatus } from './enums/UserStatus.enum'
import { WhereCondition } from '../../core/ports/FindOptions'

export class UserService {
  // private userRepository = ormModule.getDataSource().getRepository(User)

  constructor(protected readonly userRepository: IBaseRepository<IUser>) {}

  async createUser(createUserDto: CreateUserDto): Promise<UserResponseDto> {
    const existingUser = await this.userRepository.findOne({
      where: [
        { email: createUserDto.email },
        { username: createUserDto.username }
      ]
    })

    // I was using MySql unique index for this handling, but now the TypeORM only returns table.IDX_444..., even when I tried to use custom index by decoration, so I had to create this check here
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

    const user = await this.userRepository.create(createUserDto)

    return new UserResponseDto(user)
  }

  async findAll(
    userFilters?: FindUserParams,
    pagination?: PaginationParams,
    sortation?: SortationParams,
    searcherId?: number
    // byAdmin: boolean = fasle
  ): Promise<[IUser[], number]> {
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
      .where('users.id != :userId', { userId: searcherId })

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

  async findUserById(
    id: number,
    {
      addPassword = false
    }: {
      isSignup?: boolean
      addPassword?: boolean
    } = {}
  ): Promise<UserResponseDto> {
    const user = await this.findUserOrFail({ id })

    return new UserResponseDto(user, addPassword)
  }

  async findUser(
    where: WhereCondition | WhereCondition[]
  ): Promise<UserResponseDto> {
    const user = await this.findUserOrFail(where)

    return new UserResponseDto(user)
  }

  async findActiveVerifiedUser(
    where: WhereCondition | WhereCondition[]
  ): Promise<UserResponseDto> {
    const user = await this.findUserOrFail(where)

    throwInactiveUserError(user)
    throwUnverifiedUserError(user)

    return new UserResponseDto(user)
  }

  async findPotentialUser(
    where: WhereCondition | WhereCondition[]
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

    const updatedUser = await this.userRepository.findOneAndUpdate(
      { id: user.id },
      updateUserDto
    )

    if (!updatedUser) throw new AppError('لم يتم العثور على المستخدم', 404)

    return new UserResponseDto(updatedUser)
  }

  async deleteUser(user: UserResponseDto): Promise<void> {
    const updatedUser = await this.userRepository.findOneAndUpdate(
      { id: user.id },
      { status: UserStatus.inactive }
    )

    if (!updatedUser) throw new AppError('فشل حذف المستخدم', 404)

    return
  }

  async deleteUserFromDatabase(id: number): Promise<void> {
    await this.userRepository.delete({ id })
  }

  private async findUserOrFail(
    where: WhereCondition | WhereCondition[]
  ): Promise<IUser> {
    const user = await this.userRepository.findOne({
      where
    })

    if (!user) throw new AppError('لم يتم العثور على هذا الحساب', 404)
    throwInactiveUserError(user)
    // we didn't add throwUnverifiedUserError here, because the signup process depends on this method that allows us to confirm their accounts later

    return user
  }
}
