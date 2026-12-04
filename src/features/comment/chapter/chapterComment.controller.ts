import { CommentController } from '../comment.controller'
import { ChapterCommentService } from './chapterComment.service'
import { ChapterCommentImageService } from './chapterCommentImage.service'

export class ChapterCommentController extends CommentController<
  'chapterComment',
  ChapterCommentService
> {
  constructor(
    chapterCommentService: ChapterCommentService,
    chapterCommentImageService: ChapterCommentImageService
  ) {
    super(chapterCommentService, chapterCommentImageService)
  }
}
