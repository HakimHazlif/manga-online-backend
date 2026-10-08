import fs from 'fs'
import { CommentImageDto } from './dto/delete-comment-images.dto'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { ICommentImage } from './commentImage.interface'
import { BaseService } from '../../core/services/base.service'
import { commentImageSelector } from '../../adapters/prisma/selectors/comment.selector'
import { SelectConfig } from '../../core/ports/RepositoryOptions'
import { IMangaComment } from './manga/mangaComment.inteface'
import { IChapterComment } from './chapter/chapterComment.inteface'
import { IPostComment } from './post/postComment.inteface'

export type CommentImangeModelName =
  'mangaCommentImage' | 'chapterCommentImage' | 'postCommentImage'

export type CommentImageConfig = {
  mangaCommentImage: { comment: IMangaComment }
  chapterCommentImage: { comment: IChapterComment }
  postCommentImage: { comment: IPostComment }
}

export type CommentImageModel<T extends CommentImangeModelName> = ICommentImage<
  CommentImageConfig[T]['comment']
>

export class CommentImageService<
  TModel extends CommentImangeModelName
> extends BaseService<CommentImageModel<TModel>> {
  constructor(
    protected readonly commentImageRepository: IBaseRepository<
      CommentImageModel<TModel>
    >,
    table: 'mangaCommentImage' | 'chapterCommentImage' | 'postCommentImage'
  ) {
    const selectCommentImage: SelectConfig<CommentImageModel<TModel>> = {
      ...commentImageSelector
    }
    super(commentImageRepository, selectCommentImage, table)
  }

  async insertImages(newImages: { imageUrl: string; commentId: string }[]) {
    return this.repository.create({ data: newImages })
  }

  async deleteImages(images: CommentImageDto[]) {
    const deletedImages = await this.repository.delete(images)

    if (deletedImages.affected === images.length)
      images.forEach(async (img) => {
        // delete image file from server
        const imagePath = `public${img.imageUrl}`
        fs.unlink(imagePath, (err) => {
          if (err) console.error('Error deleting image file:', err)
        })
      })
  }
}
