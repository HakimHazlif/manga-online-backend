import { ResultSetHeader, RowDataPacket } from 'mysql2'
import pool from '../database'
import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError'
import Comment from '../models/comment.model'
import { RequestBody } from '../types/filter.type'

export const getCommments = catchAsync(async (req, res, next) => {
  const { id } = req.params
  const type = req.originalUrl.split('/')[3]

  const [comments] = await pool.query<RowDataPacket[]>(
    `
      SELECT
        comments.*,
        users.id AS user_id,
        users.username AS user_username,
        users.avatar AS user_avatar
      FROM comments
      JOIN users ON users.id = comments.user_id
      WHERE commentable_id = ? AND commentable_type = ?
      LIMIT 10 OFFSET 0
    `,
    [id, type]
  )

  if (!comments || (Array.isArray(comments) && comments.length === 0))
    return next(new AppError(`لا يوجد تعليقات خاصة بالفصل ${id}`, 404))

  const modifiedComments = comments.map((el) => ({
    ...el,
    user: {
      id: el.user_id,
      username: el.user_username,
      avatar: el.user_avatar
    }
  }))

  res.status(200).json({
    status: 'success',
    data: modifiedComments
  })
})

export const createComment = catchAsync(async (req, res, next) => {
  const type = req.originalUrl.split('/')[3]
  const user_id = Number(req.user?.id)
  const id = req.params.id
  const commentId = req.params.commentId
  const { content, has_spoiler } = req.body

  const data: RequestBody = {
    content,
    has_spoiler: has_spoiler ?? 0,
    commentable_type: type,
    user_id
  }
  if (commentId) data.parent_id = Number(commentId)
  else data.commentable_id = Number(id)

  const newComment = await Comment.create(data)

  if (!newComment) return next(new AppError('Add comment failed', 401))

  res.status(200).json({
    status: 'success',
    data: newComment
  })
})
