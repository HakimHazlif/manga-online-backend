import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError.class'
// import { Comment, Review } from '../types/review.type'
import Review from '../models/review.model'

// export const getChapterReviews = catchAsync(async (req, res, next) => {
//   const { id } = req.params

//   const [reviews] = await pool.query<RowDataPacket[]>(
//     `
//       SELECT
//         reviews.id,
//         reviews.review,
//         reviews.rating,
//         reviews.likes,
//         reviews.has_spoiler,
//         reviews.created_at,
//         reviews.updated_at,
//         reviews.comments_count,
//         users.id AS user_id,
//         users.username,
//         users.avatar
//       FROM reviews
//       JOIN users ON reviews.user_id = users.id
//       WHERE reviews.chapter_id = ?
//       ORDER BY created_at DESC
//       LIMIT 10 OFFSET 0
//     `,
//     [id]
//   )

//   if (!reviews || (Array.isArray(reviews) && reviews.length === 0))
//     return next(new AppError(`لا يوجد ريفيوات خاصة بالفصل ${id}`, 404))

//   const modifiedReviews = reviews.map((el) => ({
//     ...el,
//     user: {
//       id: el.user_id,
//       username: el.username,
//       avatar: el.avatar
//     }
//   })) as Review[]

//   res.status(200).json({
//     status: 'success',
//     data: modifiedReviews
//   })
// })

export const createReview = catchAsync(async (req, res, next) => {
  const user_id = req.user?.id
  const manga_id = req.params.id
  const { review, rating, has_spoiler } = req.body

  const newReview =
    user_id &&
    (await Review.create({
      user_id,
      manga_id,
      review,
      rating,
      has_spoiler: has_spoiler ?? 0
    }))

  if (!newReview) return next(new AppError('Add review failed', 401))

  res.status(200).json({
    status: 'suucces',
    data: newReview
  })
})

// export const updateUserReview = catchAsync(async (req, res, next) => {
//   const id = req.user?.id
//   const reviewId = req.params.id

//   const keys = req.fieldsQuery
//   const values = req?.valuesQuery ?? []

//   const [result] = await pool.query(
//     `
//       UPDATE reviews
//       SET ${keys}
//       WHERE id = ? reviewId AND user_id = ?
//     `[...values, reviewId, id]
//   )
// })
