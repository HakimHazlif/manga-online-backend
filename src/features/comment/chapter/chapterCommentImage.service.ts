import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { CommentImageService } from '../commentImage.service'
import { IChapterCommentImage } from './chapterCommentImage.interface'

export class ChapterCommentImageService extends CommentImageService<'chapterComment'> {
  constructor(
    protected readonly commentImageRepository: IBaseRepository<IChapterCommentImage>
  ) {
    super(commentImageRepository, 'chapterCommentImage')
  }
}
