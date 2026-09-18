import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { CommentService } from '../comment.service'
import { IMangaComment } from './mangaComment.inteface'

export class MangaCommentService extends CommentService<'mangaComment'> {
  constructor(
    protected readonly mangaCommentRepository: IBaseRepository<IMangaComment>
  ) {
    super(mangaCommentRepository, 'mangaComment')
  }
}
