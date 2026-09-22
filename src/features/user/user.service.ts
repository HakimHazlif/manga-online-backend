import 'dotenv/config'
import { CreateUserDto } from './dto/create-user.dto'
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
import {
  SelectConfig,
  WhereCondition
} from '../../core/ports/RepositoryOptions'
import { FindOptionsBuilder } from '../../core/builders/FindOptionsBuilder'
import { FilterParams } from '../../common/filter.params'
import { safeUserSelector } from '../../adapters/prisma/selectors/user.selector'
import { UniqueConstraintViolationError } from '../../core/uniqueConstraintViolationError'
import { Password } from './auth/utils/Password'

// Task: this class should be refactored to meet the security standards.
// - Use widely select property.
// - Create a specific method that carefuly exposes sensetive data for limited purposes (sign up, log in, etc)
export class UserService {
  constructor(
    protected readonly userRepository: IBaseRepository<IUser>,
    private readonly password: Password
  ) {}

  async checkTakenAccount(createUserDto: CreateUserDto): Promise<void> {
    const existingUser = await this.userRepository.findOne({
      where: [
        { email: createUserDto.email },
        { username: createUserDto.username }
      ],
      select: safeUserSelector
    })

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
  }

  async createUser(
    createUserDto: CreateUserDto & { roleId: string }
  ): Promise<IUser> {
    const hashedPassword: string = await this.password.hashPassword(
      createUserDto.password
    )

    let created: IUser
    try {
      created = await this.userRepository.createOne({
        data: { ...createUserDto, password: hashedPassword }
      })
    } catch (error) {
      // #9: closes the race the pre-check above can't fully close on
      // its own — if two signups for the same email/username land
      // concurrently, both can pass the findOne check before either
      // commits. This catches the DB's actual unique-constraint
      // violation (translated to an ORM-agnostic error by the adapter)
      // for that window.
      if (error instanceof UniqueConstraintViolationError) {
        if (error.fields.includes('username')) {
          throw new AppError(
            'اسم المستخدم مستعمل بالفعل. يرجى استعمال اسم آخر',
            400
          )
        }
        throw new AppError(
          'البريد الالكتروني مستعمل بالفعل. يرجى استعمال بريد الكتروني آخر',
          400
        )
      }
      throw error
    }

    const user = await this.userRepository.findOne({
      where: { id: created.id },
      relations: { role: true }
    })

    if (!user) throw new AppError('تسجيل حسابك فشل. يرجى المحاولة لاحقا', 400)

    return user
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

  async findUserById(id: string): Promise<IUser> {
    const user = await this.findUserOrFail({ id })

    return user
  }

  async findUser({
    where,
    select
  }: {
    where: WhereCondition<IUser> | WhereCondition<IUser>[]
    select?: SelectConfig<IUser>
  }): Promise<IUser> {
    const user = await this.findUserOrFail(where, select)

    return user
  }

  async findActiveVerifiedUser(
    where: WhereCondition<IUser> | WhereCondition<IUser>[]
  ): Promise<IUser> {
    const user = await this.findUserOrFail(where)

    throwInactiveUserError(user)
    throwUnverifiedUserError(user)

    return user
  }

  async findPotentialUser(
    where: WhereCondition<IUser> | WhereCondition<IUser>[]
  ): Promise<IUser | null> {
    const user = await this.userRepository.findOne({
      where,
      select: safeUserSelector,
      relations: { role: true }
    })

    if (!user) return null

    return user
  }

  async findUserAndUpdate(
    id: string,
    updateUserDto: UpdateUserDto
  ): Promise<IUser> {
    const user = await this.findUser({ where: { id } })

    return this.updateUser(user, updateUserDto)
  }

  async updateUser(user: IUser, updateUserDto: UpdateUserDto): Promise<IUser> {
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

    return updatedUser
  }

  async deleteUser(user: IUser): Promise<void> {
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
    where: WhereCondition<IUser> | WhereCondition<IUser>[],
    select: SelectConfig<IUser> = safeUserSelector
  ): Promise<IUser> {
    const user = await this.userRepository.findOne({
      where,
      select,
      relations: select.role ? { role: true } : {}
    })

    if (!user) throw new AppError('لم يتم العثور على هذا الحساب', 404)
    throwInactiveUserError(user)
    // we didn't add throwUnverifiedUserError here, because the signup process depends on this method that allows us to confirm their accounts later

    return user
  }
}
