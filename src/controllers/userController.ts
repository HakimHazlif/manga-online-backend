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
