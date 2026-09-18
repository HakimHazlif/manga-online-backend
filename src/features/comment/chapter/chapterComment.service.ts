import { CommentService } from '../comment.service'
import { IChapterComment } from './chapterComment.inteface'
import { IBaseRepository } from '../../../core/ports/BaseRepository'

export class ChapterCommentService extends CommentService<'chapterComment'> {
  constructor(
    protected readonly chapterCommentRepository: IBaseRepository<IChapterComment>
  ) {
    super(chapterCommentRepository, 'chapterComment')
  }
}
