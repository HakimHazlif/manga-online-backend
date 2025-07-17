import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { NextFunction, Response } from 'express'
import AppError from '../utils/appError'
import catchAsync from '../utils/catchAsync'
import pool from '../database'
import { ResultSetHeader, RowDataPacket } from 'mysql2'
import { UserType } from '../types/user'
import 'dotenv/config'

const signAccessToken = (id: number, next: NextFunction) => {
  const secret = process.env.JWT_SECRET as string

  if (!secret) {
    return next(new AppError('Something went wrong', 500))
  }

  const expiresIn = parseInt(process.env.JWT_EXPIRATION || '1', 10)

  return jwt.sign({ id }, secret, {
    expiresIn: `${expiresIn}d`
  })
}

const createSendToken = (
  user: UserType,
  codeStatus: number,
  res: Response,
  next: NextFunction
) => {
  const token = signAccessToken(user.id, next)
  res.cookie('jwt', token, {
    httpOnly: true,
    expires: new Date(
      Date.now() + Number(process.env.JWT_EXPIRES_IN) * 24 * 60 * 60 * 1000
    )
  })

  res.status(codeStatus).json({
    status: 'success',
    accessToken: token,
    data: {
      user
    }
  })
}

export const signup = catchAsync(async (req, res, next) => {
  const { firstName, lastName, email, password, role } = req.body

  if (!password || !firstName || !lastName || !email)
    return next(
      new AppError(
        'Missing required fields: first name, last name, email, password',
        400
      )
    )

  const hashedPassword = await bcrypt.hash(password, 12)
  const username = `${firstName} ${lastName}`
  const safeRole = !role ? 'user' : role

  const [result] = await pool.query<ResultSetHeader>(
    `
      INSERT INTO users (username, email, password, role)
      VALUES (?, ?, ?, ?)
    `,
    [username, email, hashedPassword, safeRole]
  )

  if (!result.insertId)
    return next(
      new AppError('Failed to create new user. Please try again later.', 500)
    )

  const [userRows] = await pool.query<RowDataPacket[]>(
    `
      SELECT id, username, email, bio, avatar, role, status, theme, created_at FROM users
      WHERE id = ?;
    `,
    [result.insertId]
  )

  if (!userRows || (Array.isArray(userRows) && userRows.length === 0))
    return next(
      new AppError('Failed to create new user. Please try again later.', 500)
    )

  const newUser = userRows[0] as UserType

  createSendToken(newUser, 201, res, next)
})

export const login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body

  if (!email || !password) {
    return next(
      new AppError('Missing required fields: email and password', 400)
    )
  }

  const [userRow] = await pool.query<RowDataPacket[]>(
    `
      SELECT id, username, email, password, bio, avatar, role, status, theme, created_at, updated_at FROM users
      WHERE email = ?;
    `,
    [email]
  )
  const user = userRow[0] as UserType

  if (!user) return next(new AppError('User not found', 404))

  const correctPassword = user.password
    ? await bcrypt.compare(password, user.password)
    : false

  if (!correctPassword) return next(new AppError('Invalid cerdintial', 401))

  user.password = undefined

  createSendToken(user, 200, res, next)
})
