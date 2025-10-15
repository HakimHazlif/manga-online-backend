import fs from 'fs/promises'
import { UserService } from '../services/user.service'
import catchAsync from '../utils/catchAsync'
import { FindUserParams } from '../dtos/user/find-user.params'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import AppError from '../utils/appError.class'
import {
  OkResponse,
  OkResponseWithMetadata
} from '../utils/successfulResponse.class'
import path from 'path'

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

    const user = await this.userService.findUserById({
      id: Number(id),
      isSignup: true // to find unverified-signup user as well
    })

    new OkResponse(res, user).send()
  })

  deleteUser = catchAsync(async (req, res, next) => {
    const { id } = req.params

    const user = await this.userService.findUserById({ id: Number(id) })

    if (!user) return next(new AppError('لم يتم العثور على هذا الحساب', 404))

    await this.userService.deleteUser(user)

    res.sendStatus(204)
  })

  deleteUserCompletely = catchAsync(async (req, res, next) => {
    const { id } = req.params

    const user = await this.userService.findUser({ id: Number(id) })

    if (!user) return next(new AppError('لم يتم العثور على هذا الحساب', 404))

    await this.userService.deleteUserFromDatabase(user.id)

    res.sendStatus(204)
  })

  findOwnAccount = catchAsync(async (req, res, next) => {
    const userId = req.user?.id

    const user = await this.userService.findUserById({ id: Number(userId) })

    new OkResponse(res, user).send()
  })

  updateOwnProfile = catchAsync(async (req, res, next) => {
    const userId = req.user?.id
    const data = req.body

    const user = await this.userService.findUserById({ id: Number(userId) })

    if (!user) return next(new AppError('لم يتم العثور على هذا الحساب', 404))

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
    const userId = req.user?.id

    const user = await this.userService.findUserById({ id: Number(userId) })

    if (!user) return next(new AppError('لم يتم العثور على هذا الحساب', 404))

    await this.userService.deleteUser(user)

    res.sendStatus(204)
  })
}
