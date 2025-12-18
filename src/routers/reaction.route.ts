import express from 'express'
import {
  authController,
  commentController,
  reactController
} from '../config/instances'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import { CreateReactDto } from '../dtos/reaction/create-react.dto'

const router = express.Router()

router
  .route('/:commentId')
  .post(
    authController.authProtect,
    validRequiredParams([{ param: 'commentId', isNumric: true }]),
    validateBodyDto(CreateReactDto),
    commentController.doesTheCommentExist,
    reactController.creat
  )

export default router
