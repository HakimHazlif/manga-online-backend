import User from '../models/user.model'
import { UserType } from '../types/user.types'
import { deleteOne, getAll, getOne, updateOne } from './handleFactory'

export const getAllUser = getAll({
  Model: User,
  tableLabel: 'users',
  sanitizedColumns:
    'id, username, email, bio, avatar, role_id, status, created_at, updated_at, last_login'
})

export const getUser = getOne({
  table: 'users',
  whereClause: 'WHERE id = ?',
  errorMessage: 'User with this id not found',
  sanitizedColumns:
    'id, username, email, bio, avatar, role_id, status, created_at, updated_at, last_login'
})

export const updateUser = updateOne('users', 'user')
export const deleteUser = deleteOne('users', 'user', 'WHERE id = ?')
