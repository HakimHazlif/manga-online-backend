import { composer } from '../../../config/ormModule'
import { MangaCommentImageService } from '../manga/mangaCommentImage.service'
import { ChapterCommentController } from './chapterComment.controller'
import { ChapterCommentService } from './chapterComment.service'
import { ChapterCommentImageService } from './chapterCommentImage.service'

const chapterCommentImageService = composer.createService(
  'ChapterCommentImage',
  ChapterCommentImageService
)

const { service: chapterCommentService, controller: chapterCommentController } =
  composer.createModule(
    'ChapterComment',
    ChapterCommentService,
    ChapterCommentController,
    {
      injectIntoController: [chapterCommentImageService]
    }
  )

export { chapterCommentService, chapterCommentController }
