import { ResultSetHeader, RowDataPacket } from 'mysql2'
import pool from '../database'
import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError'
import Comment, { CommentableTypes } from '../models/comment.model'
import { RequestBody } from '../types/filter.type'

// export const getReviewCommments = catchAsync(async (req, res, next) => {
//   const { id } = req.params

//   const [comments] = await pool.query<RowDataPacket[]>(
//     `
//       SELECT
//         comments.id,
//         comments.comment,
//         comments.likes,
//         comments.has_spoiler,
//         comments.review_id,
//         comments.created_at,
//         comments.updated_at,
//         users.id AS user_id,
//         users.username,
//         users.avatar
//       FROM comments
//       JOIN users ON comments.user_id = users.id
//       WHERE review_id = ?
//       LIMIT 10 OFFSET 0
//     `,
//     [id]
//   )

//   if (!comments || (Array.isArray(comments) && comments.length === 0))
//     return next(new AppError(`لا يوجد تعليقات خاصة بالفصل ${id}`, 404))

//   // const modifiedComments = comments.map((el) => ({
//   //   ...el,
//   //   user: {
//   //     id: el.user_id,
//   //     username: el.username,
//   //     avatar: el.avatar
//   //   }
//   // })) as Comment[]

//   res.status(200).json({
//     status: 'success',
//     data: modifiedComments
//   })
// })

export const createComment = catchAsync(async (req, res, next) => {
  const type = req.originalUrl.split('/')[3]
  const user_id = Number(req.user?.id)
  const id = req.params.id
  const commentId = req.params.commentId
  const { content, has_spoiler } = req.body

  console.log(req.body)

  const data: RequestBody = {
    content,
    has_spoiler,
    commentable_type: type === 'chapters' ? 'chapter' : type,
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
