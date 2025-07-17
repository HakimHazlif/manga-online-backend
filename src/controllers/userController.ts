import { RowDataPacket } from 'mysql2'
import pool from '../database'
import AppError from '../utils/appError'
import catchAsync from '../utils/catchAsync'
import { getAll } from './handleFactory'

export const getAllUser = getAll(
  'users',
  'users',
  'id, username, email, bio, avatar, role, status, created_at, updated_at, last_login'
)

export const getUser = catchAsync(async (req, res, next) => {
  const { id } = req.params

  if (!id) return next(new AppError(`Missing required parameter: 'id'`, 400))

  const [userRow] = await pool.query<RowDataPacket[]>(
    `
      SELECT id, username, email, bio, avatar, role, status, created_at, updated_at, last_login from users
      WHERE id = ?
    `,
    [id]
  )

  if (!userRow || (Array.isArray(userRow) && userRow.length === 0))
    return next(new AppError(`User with ${id} ID not found`, 404))

  res.status(200).json({
    status: 'success',
    data: {
      user: userRow[0]
    }
  })
})
