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
import { FilterParams } from '../../common/filter.params'
import { IUser } from './user.interface'

export class UserController {
  constructor(private readonly userService: UserService) {}

  findAllUser = catchAsync(async (req, res, next) => {
    const userId = req.user?.id
    const filters: FilterParams<IUser> = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams = res.locals.sorting

    const [results, total] = await this.userService.findAll(
      filters,
      pagination,
      sorting,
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

    const user = await this.userService.findUserById(id, {
      isSignup: true // to find unverified-signup user as well
    })

    new OkResponse(res, new UserResponseDto(user)).send()
  })

  deleteUser = catchAsync(async (req, res, next) => {
    const { id } = req.params

    const user = await this.userService.findUserById(id)

    if (!user) return next(new AppError('لم يتم العثور على هذا المستخدم', 404))

    await this.userService.deleteUser(user)

    res.sendStatus(204)
  })

  deleteUserCompletely = catchAsync(async (req, res, next) => {
    const { id } = req.params

    const user = await this.userService.findUser({ id })

    if (!user) return next(new AppError('لم يتم العثور على هذا المستخدم', 404))

    await this.userService.deleteUserFromDatabase(user.id)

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
