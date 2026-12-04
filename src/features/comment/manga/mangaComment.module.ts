import { composer } from '../../../config/ormModule'
import { MangaCommentController } from './mangaComment.controller'
import { MangaCommentService } from './mangaComment.service'
import { MangaCommentImageService } from './mangaCommentImage.service'

const mangaCommentImageService = composer.createService(
  'MangaCommentImage',
  MangaCommentImageService
)

const { service: mangaCommentService, controller: mangaCommentController } =
  composer.createModule(
    'MangaComment',
    MangaCommentService,
    MangaCommentController,
    {
      injectIntoController: [mangaCommentImageService]
    }
  )

export { mangaCommentService, mangaCommentController }
