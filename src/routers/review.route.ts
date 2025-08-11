import express from 'express'
import commentRouter from './comment.route'

const router = express.Router()

router.use('/:id/comments', commentRouter)
// .get(validRequiredParams(), getReviewCommments)

export default router
