import { CommentController } from '../comment.controller'
import { MangaCommentService } from './mangaComment.service'
import { MangaCommentImageService } from './mangaCommentImage.service'

export class MangaCommentController extends CommentController<
  'mangaComment',
  MangaCommentService
> {
  constructor(
    mangaCommentService: MangaCommentService,
    mangaCommentImageService: MangaCommentImageService
  ) {
    super(mangaCommentService, mangaCommentImageService)
  }
}
