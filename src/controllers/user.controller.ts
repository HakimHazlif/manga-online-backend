import fs from 'fs/promises'
import { UserService } from '../services/user.service'
import catchAsync from '../utils/catchAsync'
import { FindUserParams } from '../dtos/user/find-user.params'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import AppError from '../utils/error/AppError'

import path from 'path'
import { UserResponseDto } from '../dtos/user/user-response.dto'
import { OkResponse } from '../utils/response/OkResponse'
import { OkResponseWithMetadata } from '../utils/response/OkResponseWithMetadata'

export class UserController {
  constructor(private readonly userService: UserService) {}

  findAllUser = catchAsync(async (req, res, next) => {
    const userId = req.user?.id
    const filters: FindUserParams = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sortation: SortationParams = res.locals.sortation

    const [results, total] = await this.userService.findAll(
      filters,
      pagination,
      sortation,
      Number(userId)
    )

    new OkResponseWithMetadata(
      res,
      results,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })

  findUser = catchAsync(async (req, res, next) => {
    const { id } = req.params

    const user = await this.userService.findUserById(Number(id), {
      isSignup: true // to find unverified-signup user as well
    })

    new OkResponse(res, user).send()
  })

  deleteUser = catchAsync(async (req, res, next) => {
    const { id } = req.params

    const user = await this.userService.findUserById(Number(id))

    if (!user) return next(new AppError('لم يتم العثور على هذا المستخدم', 404))

    await this.userService.deleteUser(user)

    res.sendStatus(204)
  })

  deleteUserCompletely = catchAsync(async (req, res, next) => {
    const { id } = req.params

    const user = await this.userService.findUser({ id: Number(id) })

    if (!user) return next(new AppError('لم يتم العثور على هذا المستخدم', 404))

    await this.userService.deleteUserFromDatabase(user.id)

    res.sendStatus(204)
  })

  findOwnAccount = catchAsync(async (req, res, next) => {
    const user = req.user

    new OkResponse(res, user).send()
  })

  updateOwnProfile = catchAsync(async (req, res, next) => {
    const user = req.user as UserResponseDto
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

    new OkResponse(res, updatedUser).send()
  })

  deleteOwnAccount = catchAsync(async (req, res, next) => {
    const user = req.user as UserResponseDto

    await this.userService.deleteUser(user)

    res.sendStatus(204)
  })
}
