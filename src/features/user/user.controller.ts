import fs from 'fs/promises'
import path from 'path'
import { UserService } from './user.service'
import catchAsync from '../../utils/catchAsync'
import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import AppError from '../../utils/error/AppError'
import { UserResponseDto } from './dto/user-response.dto'
import { OkResponse } from '../../utils/response/OkResponse'
import { OkResponseWithMetadata } from '../../utils/response/OkResponseWithMetadata'
import { WhereCondition } from '../../core/ports/RepositoryOptions'
import { IUser } from './user.interface'

export class UserController {
  constructor(private readonly userService: UserService) {}

  /** `GET /users`: the dashboard list (`view_users`). */
  findManageable = catchAsync(async (req, res, next) => {
    const filters: WhereCondition<IUser> = res.locals.filterQueries ?? {}
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<IUser> = res.locals.sorting

    const [results, total] = await this.userService.findManageable(
      filters,
      pagination,
      sorting
    )

    new OkResponseWithMetadata(
      res,
      results,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })

  /** `GET /users/:id` (`view_users`). */
  findManageableUser = catchAsync(async (req, res, next) => {
    const user = await this.userService.findManageableById(req.params.id)

    new OkResponse(res, user).send()
  })

  /** `PATCH /users/:id/status` (`edit_users`). */
  updateStatus = catchAsync(async (req, res, next) => {
    const actor = req.user

    if (!actor) return next(new AppError('لم يتم العثور على أي حساب', 404))

    const user = await this.userService.changeStatus(
      actor,
      req.params.id,
      req.body.status
    )

    new OkResponse(res, user).send()
  })

  /** `DELETE /users/:id` (`delete_users`): removes the row for good. */
  deleteUserCompletely = catchAsync(async (req, res, next) => {
    const actor = req.user

    if (!actor) return next(new AppError('لم يتم العثور على أي حساب', 404))

    await this.userService.deleteCompletely(actor, req.params.id)

    res.sendStatus(204)
  })

  findOwnAccount = catchAsync(async (req, res, next) => {
    const user = req.user

    if (!user) return next(new AppError('لم يتم العثور على المستخدم', 404))

    new OkResponse(res, new UserResponseDto(user)).send()
  })

  updateOwnProfile = catchAsync(async (req, res, next) => {
    const user = req.user as IUser
    const data = req.body

    if (req.file && user.avatar) {
      try {
        const oldPath = path.join(
          process.cwd(),
          'public',
          user.avatar.replace(/^\//, '')
        )
        await fs.unlink(oldPath)
      } catch (error) {
        console.error('فشل حذف الـavatar القديم', error)
      }
    }

    const updatedUser = await this.userService.updateUser(user, data)

    new OkResponse(res, new UserResponseDto(updatedUser)).send()
  })

  deleteOwnAccount = catchAsync(async (req, res, next) => {
    const user = req.user

    if (!user) return next(new AppError('لم يتم العثور على المستخدم', 404))

    await this.userService.deleteUser(user)

    res.sendStatus(204)
  })
}
