import User from '../models/user.model'
import { deleteOne, getAll, getOne, updateOne } from '../core/base.controller'
import { UserService } from '../services/user.service'
import catchAsync from '../utils/catchAsync'
import { FindUserParams } from '../dtos/user/find-user.params'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import AppError from '../utils/appError.class'
import { UserStatus } from '../types/user.types'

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

    res.status(200).json({
      status: 'success',
      data: results,
      metadata: {
        page:
          pagination.offset === 0
            ? 1
            : pagination.offset / pagination.limit + 1,
        resultsNumber: results?.length || 0,
        pages: pagination.limit > 0 ? Math.ceil(total / pagination.limit) : 0,
        total
      }
    })
  })

  findUser = catchAsync(async (req, res, next) => {
    const { id } = req.params

    const user = await this.userService.findUserById({ id: Number(id) })

    res.status(200).json({
      status: 'success',
      data: user
    })
  })

  deleteUser = catchAsync(async (req, res, next) => {
    const { id } = req.params

    const user = await this.userService.findUserById({ id: Number(id) })

    if (!user) return next(new AppError('Cannot find this account', 404))

    await this.userService.deleteUser(user)

    res.sendStatus(204)
  })

  deleteUserCompletely = catchAsync(async (req, res, next) => {
    const { id } = req.params

    const user = await this.userService.findUser({ id: Number(id) })

    if (!user) return next(new AppError('Cannot find this account', 404))

    await this.userService.deleteUserFromDatabase(user.id)

    res.sendStatus(204)
  })

  findOwnAccount = catchAsync(async (req, res, next) => {
    const userId = req.user?.id

    const user = await this.userService.findUserById({ id: Number(userId) })

    res.status(200).json({
      status: 'success',
      data: user
    })
  })

  updateOwnAccount = catchAsync(async (req, res, next) => {
    const userId = req.user?.id
    const data = req.body

    const user = await this.userService.findUserById({ id: Number(userId) })

    if (!user) return next(new AppError('Cannot find this account', 404))

    const updatedUser = await this.userService.updateUser(user, data)

    res.status(200).json({
      status: 'success',
      data: updatedUser
    })
  })

  deleteOwnAccount = catchAsync(async (req, res, next) => {
    const userId = req.user?.id

    const user = await this.userService.findUserById({ id: Number(userId) })

    if (!user) return next(new AppError('Cannot find this account', 404))

    await this.userService.deleteUser(user)

    res.sendStatus(204)
  })
}

export const getAllUser = getAll({
  Model: User,
  tableLabel: 'users',
  sanitizedColumns:
    'id, username, email, bio, avatar, role_id, status, created_at, updated_at, last_login'
})

export const getUser = getOne({
  Model: User,
  sanitizedColumns:
    'id, username, email, bio, avatar, role_id, status, created_at, updated_at, last_login'
})

export const updateUser = updateOne(User, 'user')
export const deleteUser = deleteOne(User, 'user')
