import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { CommentImageService } from '../commentImage.service'
import { IMangaCommentImage } from './mangaCommentImage.interface'

export class MangaCommentImageService extends CommentImageService<'mangaComment'> {
  constructor(
    protected readonly commentImageRepository: IBaseRepository<IMangaCommentImage>
  ) {
    super(commentImageRepository, 'mangaCommentImage')
  }
}
