import express from 'express'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import { restrictTo } from '../middlewares/protect.middleware'
import commentRouter from './comment.route'
import {
  setFilter,
  setPaginationSortation
} from '../middlewares/query.middleware'
import { authController, chapterController } from '../config/instances'
import { CreateChapterDto } from '../dtos/chapter/create-chapter.dto'
import { UpdateChapterDto } from '../dtos/chapter/update-chapter.dto'

const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, chapterController.findAll)
  .post(
    authController.authProtect,
    validateBodyDto(CreateChapterDto),
    restrictTo('add_chapter'),
    chapterController.creat
  )

router
  .route('/:id')
  .get(validRequiredParams(), chapterController.findOneById)
  .patch(
    authController.authProtect,
    restrictTo('edit_chapter'),
    validRequiredParams(),
    validateBodyDto(UpdateChapterDto),
    chapterController.update
  )
  .delete(
    authController.authProtect,
    restrictTo('delete_chapter'),
    validRequiredParams(),
    chapterController.delete
  )

router.use('/:id/comments', commentRouter)

export default router
