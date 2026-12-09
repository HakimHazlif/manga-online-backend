import 'dotenv/config'
import fs from 'fs/promises'
import path from 'path'
import { CreateUserDto } from './dto/create-user.dto'
import { UpdateUserDto } from './dto/update-user.dto'
import AppError from '../../utils/error/AppError'
import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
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
import {
  dashboardUserSelector,
  safeUserSelector
} from '../../adapters/prisma/selectors/user.selector'
import { assertCanModerate } from './utils/userProtection'
import { UniqueConstraintViolationError } from '../../core/uniqueConstraintViolationError'
import { Password } from './auth/utils/Password'

// TODO: this class should be refactored to meet the security standards.
// - Use widely select property.
// - Create a specific method that carefuly exposes sensetive data for limited purposes (sign up, log in, etc)
export class UserService {
  constructor(
    protected readonly userRepository: IBaseRepository<IUser>,
    private readonly password: Password
  ) {}

  async checkTakenAccount(
    createUserDto: CreateUserDto
  ): Promise<'username' | 'email' | ''> {
    const existingUser = await this.userRepository.findOne({
      where: [
        { email: createUserDto.email },
        { username: createUserDto.username }
      ],
      select: safeUserSelector
    })

    if (!existingUser) return ''

    if (createUserDto.username === existingUser.username) {
      return 'username'
    } else return 'email'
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
      console.log('UserService: createUser error:', error)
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
      include: { role: true }
    })

    if (!user) throw new AppError('تسجيل حسابك فشل. يرجى المحاولة لاحقا', 400)

    return user
  }

  /**
   * The dashboard list. Only safe fields are selected: never the password,
   * tokens or reset/verification secrets.
   */
  async findManageable(
    filters?: WhereCondition<IUser>,
    pagination?: PaginationParams,
    sorting?: SortingParams<IUser>
  ): Promise<[IUser[], number]> {
    return await this.userRepository.findAndCount({
      where: filters,
      select: dashboardUserSelector,
      orderBy: sorting ? { [sorting.sortBy]: sorting.sortOrder } : {},
      skip: pagination?.offset ?? 0,
      take: pagination?.limit ?? 20
    })
  }

  async findManageableById(id: string): Promise<IUser> {
    const user = await this.userRepository.findOne({
      where: { id },
      select: dashboardUserSelector
    })

    if (!user) throw new AppError('لم يتم العثور على هذا المستخدم', 404)

    return user
  }

  /**
   * Changes the status of another user (`edit_users`).
   *
   * The target is read fresh and its role checked here, in the service, so
   * the ADMIN protection holds whichever route or permission led to this call.
   * The write is pinned to the role that was checked: if the user's role
   * changed in between, nothing is written and the caller gets a 409.
   */
  async changeStatus(
    actor: Pick<IUser, 'id'>,
    targetId: string,
    status: UserStatus
  ): Promise<IUser> {
    const target = await this.findModerationTarget(targetId)

    assertCanModerate(actor, target)

    if (target.status !== status) {
      // one atomic UPDATE ... WHERE id AND role_id. The returned rows hold
      // every column, so they are only used to tell whether one matched.
      const updated = await this.userRepository.update({
        where: { id: target.id, roleId: target.roleId },
        data: {
          status,
          // a banned or deactivated account must not be able to refresh its session
          ...(status !== UserStatus.active && {
            refreshToken: null,
            refreshTokenFamily: null,
            refreshTokenIssuedAt: null
          })
        }
      })

      if (Array.isArray(updated) && updated.length === 0)
        throw new AppError(
          'تغيّر هذا المستخدم أثناء العملية. يرجى إعادة المحاولة',
          409
        )

      console.info(
        `[audit] user ${actor.id} changed status of ${target.id} (${target.username}): ${target.status} -> ${status}`
      )
    }

    return await this.findManageableById(target.id)
  }

  /**
   * Removes a user from the database for good (`delete_users`). Same ADMIN
   * and self protection as `changeStatus`. A user who still owns manga,
   * chapters, comments... is refused by the database (409): ban or
   * deactivate that user instead.
   */
  async deleteCompletely(
    actor: Pick<IUser, 'id'>,
    targetId: string
  ): Promise<void> {
    const target = await this.findModerationTarget(targetId)

    assertCanModerate(actor, target)

    // the role is part of the condition: an ADMIN can never match this delete
    const { affected } = await this.userRepository.delete({
      id: target.id,
      roleId: target.roleId
    })

    if (!affected)
      throw new AppError(
        'تغيّر هذا المستخدم أثناء العملية. يرجى إعادة المحاولة',
        409
      )

    console.info(
      `[audit] user ${actor.id} deleted user ${target.id} (${target.username})`
    )

    await this.removeAvatarFile(target.avatar)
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
      include: { role: true }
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
      find: FindOptionsBuilder.create<IUser>()
        .where({ id: user.id })
        .include({ role: true })
        .build(),
      update: updateUserDto
    })

    if (!updatedUser) throw new AppError('لم يتم العثور على المستخدم', 404)

    return updatedUser
  }

  async deleteUser(user: IUser): Promise<void> {
    const updatedUser = await this.userRepository.findOneAndUpdate({
      find: FindOptionsBuilder.create<IUser>().where({ id: user.id }).build(),
      update: { status: UserStatus.inactive }
    })

    if (!updatedUser) throw new AppError('فشل حذف المستخدم', 404)

    return
  }

  /**
   * Unlike `findUserOrFail`, a banned or inactive user is a valid target:
   * a moderator must be able to reactivate or remove them.
   */
  private async findModerationTarget(id: string): Promise<IUser> {
    const target = await this.userRepository.findOne({
      where: { id },
      select: {
        id: true,
        username: true,
        avatar: true,
        roleId: true,
        status: true,
        role: { id: true, name: true }
      }
    })

    if (!target) throw new AppError('لم يتم العثور على هذا المستخدم', 404)

    return target
  }

  private async removeAvatarFile(avatar: string | null): Promise<void> {
    if (!avatar) return

    try {
      const root = path.resolve(process.cwd(), 'public')
      const file = path.resolve(root, avatar.replace(/^\//, ''))

      // never delete outside the public folder
      if (!file.startsWith(root + path.sep)) return

      await fs.unlink(file)
    } catch (error) {
      // the user is already deleted: a leftover file is not worth failing for
      console.error('UserService: could not remove the avatar file', error)
    }
  }

  private async findUserOrFail(
    where: WhereCondition<IUser> | WhereCondition<IUser>[],
    select: SelectConfig<IUser> = safeUserSelector
  ): Promise<IUser> {
    const user = await this.userRepository.findOne({
      where,
      select,
      include: select.role ? { role: true } : {}
    })

    if (!user) throw new AppError('لم يتم العثور على هذا الحساب', 404)
    throwInactiveUserError(user)
    // we didn't add throwUnverifiedUserError here, because the signup process depends on this method that allows us to confirm their accounts later

    return user
  }
}
