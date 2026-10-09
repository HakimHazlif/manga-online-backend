import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { CommentImageService } from '../commentImage.service'
import { IChapterComment } from './chapterComment.inteface'
import { IChapterCommentImage } from './chapterCommentImage.interface'

export class ChapterCommentImageService extends CommentImageService<'chapterComment'> {
  constructor(
    protected readonly commentImageRepository: IBaseRepository<IChapterCommentImage>
  ) {
    super(commentImageRepository, 'chapterComment')
  }
}
