import { ResultSetHeader, RowDataPacket } from 'mysql2'
import pool from '../database'
import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError'
import { Comment } from '../types/review.type'

export const getReviewCommments = catchAsync(async (req, res, next) => {
  const { id } = req.params

  const [comments] = await pool.query<RowDataPacket[]>(
    `
      SELECT 
        comments.id, 
        comments.comment, 
        comments.likes, 
        comments.has_spoiler, 
        comments.review_id, 
        comments.created_at, 
        comments.updated_at,
        users.id AS user_id,
        users.username,
        users.avatar
      FROM comments
      JOIN users ON comments.user_id = users.id
      WHERE review_id = ?
      LIMIT 10 OFFSET 0
    `,
    [id]
  )

  if (!comments || (Array.isArray(comments) && comments.length === 0))
    return next(new AppError(`لا يوجد تعليقات خاصة بالفصل ${id}`, 404))

  const modifiedComments = comments.map((el) => ({
    ...el,
    user: {
      id: el.user_id,
      username: el.username,
      avatar: el.avatar
    }
  })) as Comment[]

  res.status(200).json({
    status: 'success',
    data: modifiedComments
  })
})

export const createComment = catchAsync(async (req, res, next) => {
  const id = req.user?.id
  const reviewId = req.params.id
  const { comment, hasSpoiler } = req.body

  const [result] = await pool.query<ResultSetHeader>(
    `
      INSERT INTO comments (comment, has_spoiler, review_id, user_id)
      VALUES (?,?,?,?)
    `,
    [comment, hasSpoiler, reviewId, id]
  )

  if (!result || !result.insertId) return next(new AppError('', 401))

  res.status(200).json({
    data: result.insertId
  })
})
