import 'dotenv/config'
import { CreateUserDto } from './dto/create-user.dto'
import { UserResponseDto } from './dto/user-response.dto'
import { UpdateUserDto } from './dto/update-user.dto'
import AppError from '../../utils/error/AppError'
import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { QueriesFilter } from '../../utils/queriesFilter.class'
import { FindUserParams } from './dto/find-user.params'
import {
  throwInactiveUserError,
  throwUnverifiedUserError
} from '../../utils/error/errors.helper'
import { IUser } from './user.interface'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { UserStatus } from './enums/UserStatus.enum'
import { WhereCondition } from '../../core/ports/RepositoryOptions'
import { FindOptionsBuilder } from '../../core/builders/FindOptionsBuilder'
import { FilterParams } from '../../common/filter.params'
import { safeUserSelector } from '../../adapters/prisma/selectors/user.selector'

// Task: this class should be refactored to meet the security standards.
// - Use widely select property.
// - Create a specific method that carefuly exposes sensetive data for limited purposes (sign up, log in, etc)
export class UserService {
  constructor(protected readonly userRepository: IBaseRepository<IUser>) {}

  async createUser(
    createUserDto: CreateUserDto & { roleId: string }
  ): Promise<UserResponseDto> {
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

    const created = await this.userRepository.createOne({ data: createUserDto })
    const user = await this.userRepository.findOne({
      where: { id: created.id },
      relations: { role: true }
    })

    if (!user) throw new AppError('تسجيل حسابك فشل. يرجى المحاولة لاحقا', 400)

    return new UserResponseDto(user)
  }

  async findAll(
    userFilters?: FilterParams<IUser>,
    pagination?: PaginationParams,
    sorting?: SortingParams,
    searcherId?: number
    // byAdmin: boolean = fasle
  ): Promise<[IUser[], number]> {
    const query = FindOptionsBuilder.create<IUser>()
      .select({
        id: true,
        username: true,
        email: true,
        avatar: true,
        roleId: true,
        status: true,
        isVerified: true,
        createdAt: true,
        updatedAt: true,
        lastLogin: true
      })
      .where(new QueriesFilter().giveWhere(userFilters || {}))
      .andWhere({
        id: searcherId
      })
      .orderBy(
        sorting
          ? {
              [sorting.sortBy]: sorting.sortOrder
            }
          : {}
      )
      .skip(pagination?.offset ?? 0)
      .take(pagination?.limit ?? 20)

    return await this.userRepository.findAndCount(query.build())
  }

  async findUserById(
    id: string,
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
    where: WhereCondition<IUser> | WhereCondition<IUser>[]
  ): Promise<UserResponseDto> {
    const user = await this.findUserOrFail(where)

    return new UserResponseDto(user)
  }

  async findActiveVerifiedUser(
    where: WhereCondition<IUser> | WhereCondition<IUser>[]
  ): Promise<UserResponseDto> {
    const user = await this.findUserOrFail(where)

    throwInactiveUserError(user)
    throwUnverifiedUserError(user)

    return new UserResponseDto(user)
  }

  async findPotentialUser(
    where: WhereCondition<IUser> | WhereCondition<IUser>[]
  ): Promise<UserResponseDto | null> {
    const user = await this.userRepository.findOne({
      where,
      select: safeUserSelector,
      relations: { role: true }
    })

    if (!user) return null

    return new UserResponseDto(user)
  }

  async findUserAndUpdate(
    id: string,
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

    const updatedUser = await this.userRepository.findOneAndUpdate({
      findOptions: FindOptionsBuilder.create<IUser>()
        .where({ id: user.id })
        .relations({ role: true })
        .build(),
      data: updateUserDto
    })

    if (!updatedUser) throw new AppError('لم يتم العثور على المستخدم', 404)

    return new UserResponseDto(updatedUser)
  }

  async deleteUser(user: UserResponseDto): Promise<void> {
    const updatedUser = await this.userRepository.findOneAndUpdate({
      findOptions: FindOptionsBuilder.create<IUser>()
        .where({ id: user.id })
        .build(),
      data: { status: UserStatus.inactive }
    })

    if (!updatedUser) throw new AppError('فشل حذف المستخدم', 404)

    return
  }

  async deleteUserFromDatabase(id: string): Promise<void> {
    await this.userRepository.delete({ id })
  }

  private async findUserOrFail(
    where: WhereCondition<IUser> | WhereCondition<IUser>[]
  ): Promise<IUser> {
    const user = await this.userRepository.findOne({
      where,
      select: safeUserSelector,
      relations: { role: true }
    })

    if (!user) throw new AppError('لم يتم العثور على هذا الحساب', 404)
    throwInactiveUserError(user)
    // we didn't add throwUnverifiedUserError here, because the signup process depends on this method that allows us to confirm their accounts later

    return user
  }
}
